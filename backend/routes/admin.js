// ============================================================
// ADMIN ROUTES — Dashboard, call next, manage counters
// ============================================================
const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const Token = require('../models/Token');
const Queue = require('../models/Queue');
const Service = require('../models/Service');
const User = require('../models/User');

// All admin routes require login + admin role
router.use(protect, adminOnly);

// ─── DASHBOARD STATS ─────────────────────────────────────────
// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalWaiting,
      totalServedToday,
      totalUsers,
      activeServices,
      avgWaitTime
    ] = await Promise.all([
      Token.countDocuments({ status: 'waiting' }),
      Token.countDocuments({ status: 'completed', updatedAt: { $gte: today } }),
      User.countDocuments({ role: 'user' }),
      Service.countDocuments({ isActive: true }),
      Token.aggregate([
        { $match: { status: 'completed', calledAt: { $exists: true }, completedAt: { $exists: true } } },
        {
          $group: {
            _id: null,
            avg: {
              $avg: {
                $subtract: ['$completedAt', '$calledAt']
              }
            }
          }
        }
      ])
    ]);

    const avgWait = avgWaitTime.length > 0
      ? Math.round(avgWaitTime[0].avg / 60000) // ms to minutes
      : 0;

    res.json({
      totalWaiting,
      totalServedToday,
      totalUsers,
      activeServices,
      avgWaitTime: avgWait
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET ALL QUEUES ───────────────────────────────────────────
// GET /api/admin/queues
router.get('/queues', async (req, res) => {
  try {
    const services = await Service.find({ isActive: true });

    const queuesData = await Promise.all(services.map(async (service) => {
      const waitingTokens = await Token.find({
        service: service._id,
        status: 'waiting'
      })
        .sort({ priority: -1, createdAt: 1 })
        .populate('user', 'name email phone');

      const servingToken = await Token.findOne({
        service: service._id,
        status: 'serving'
      }).populate('user', 'name email phone');

      return {
        service,
        waitingTokens,
        servingToken,
        waitingCount: waitingTokens.length
      };
    }));

    res.json(queuesData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── CALL NEXT TOKEN ─────────────────────────────────────────
// POST /api/admin/call-next/:serviceId
router.post('/call-next/:serviceId', async (req, res) => {
  try {
    const io = req.app.get('io');
    const { serviceId } = req.params;

    // Mark current serving as completed
    await Token.findOneAndUpdate(
      { service: serviceId, status: 'serving' },
      { status: 'completed', completedAt: new Date() }
    );

    // Find next in queue: emergency > priority > normal, then by time
    const nextToken = await Token.findOne({
      service: serviceId,
      status: 'waiting'
    })
      .sort({ priority: -1, createdAt: 1 })
      .populate('user', 'name email');

    if (!nextToken) {
      // Update service currentToken to 0 (queue empty)
      await Service.findByIdAndUpdate(serviceId, { currentToken: 0 });
      io.emit('queue:next', { serviceId, token: null, message: 'Queue is empty' });
      return res.json({ message: 'Queue is empty', token: null });
    }

    // Update token to serving
    nextToken.status = 'serving';
    nextToken.calledAt = new Date();
    await nextToken.save();

    // Update service's currentToken
    await Service.findByIdAndUpdate(serviceId, {
      currentToken: nextToken.tokenNumber
    });

    // Update queue
    await Queue.findOneAndUpdate(
      { service: serviceId },
      {
        currentServing: nextToken._id,
        $inc: { totalServedToday: 1 }
      }
    );

    // Emit to ALL clients: who is now being served
    io.emit('queue:next', {
      serviceId,
      token: nextToken,
      message: `Now serving: ${nextToken.tokenLabel}`
    });

    // Emit specifically to that user
    io.emit(`user:${nextToken.user._id}:called`, {
      message: `Your token ${nextToken.tokenLabel} is being called! Please proceed to Counter.`,
      token: nextToken
    });

    res.json({ message: 'Next token called', token: nextToken });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── CREATE SERVICE / COUNTER ─────────────────────────────────
// POST /api/admin/service
router.post('/service', async (req, res) => {
  try {
    const { name, description, avgServiceTime, counterNumber } = req.body;
    const service = await Service.create({
      name,
      description,
      avgServiceTime,
      counterNumber
    });
    // Create queue for this service
    await Queue.create({ service: service._id });
    res.status(201).json(service);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── PAUSE / RESUME QUEUE ────────────────────────────────────
// PUT /api/admin/service/:serviceId/toggle-pause
router.put('/service/:serviceId/toggle-pause', async (req, res) => {
  try {
    const io = req.app.get('io');
    const service = await Service.findById(req.params.serviceId);
    if (!service) return res.status(404).json({ message: 'Service not found' });

    service.isPaused = !service.isPaused;
    await service.save();

    io.emit('queue:paused', {
      serviceId: service._id,
      isPaused: service.isPaused,
      serviceName: service.name
    });

    res.json({
      message: service.isPaused ? 'Queue paused' : 'Queue resumed',
      isPaused: service.isPaused
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── ADD WALK-IN USER ────────────────────────────────────────
// POST /api/admin/walk-in
router.post('/walk-in', async (req, res) => {
  try {
    const io = req.app.get('io');
    const { name, phone, serviceId, priority = 'normal' } = req.body;

    // Create/find a guest user
    let user = await User.findOne({ phone, role: 'user' });
    if (!user) {
      user = await User.create({
        name,
        phone,
        email: `walkin_${Date.now()}@guest.com`,
        role: 'user'
      });
    }

    const service = await Service.findById(serviceId);
    if (!service) return res.status(404).json({ message: 'Service not found' });

    service.lastTokenIssued += 1;
    await service.save();

    const tokenNumber = service.lastTokenIssued;
    const tokenLabel = `${service.name.charAt(0).toUpperCase()}${String(tokenNumber).padStart(3, '0')}`;

    const waitingCount = await Token.countDocuments({
      service: serviceId,
      status: 'waiting'
    });

    const token = await Token.create({
      tokenNumber,
      tokenLabel,
      user: user._id,
      service: serviceId,
      priority,
      position: waitingCount + 1,
      estimatedWaitTime: waitingCount * service.avgServiceTime,
      isWalkIn: true
    });

    await Queue.findOneAndUpdate(
      { service: serviceId },
      { $push: { tokens: token._id } }
    );

    const populated = await Token.findById(token._id)
      .populate('user', 'name phone')
      .populate('service', 'name counterNumber');

    io.emit('queue:updated', { serviceId, action: 'walk-in', token: populated });
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET ALL TOKENS FOR A SERVICE ────────────────────────────
// GET /api/admin/tokens/:serviceId
router.get('/tokens/:serviceId', async (req, res) => {
  try {
    const tokens = await Token.find({
      service: req.params.serviceId,
      status: { $in: ['waiting', 'serving'] }
    })
      .sort({ priority: -1, createdAt: 1 })
      .populate('user', 'name email phone');
    res.json(tokens);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;