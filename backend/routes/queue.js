// ============================================================
// QUEUE ROUTES — User-facing: join, view position, cancel
// ============================================================
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Token = require('../models/Token');
const Queue = require('../models/Queue');
const Service = require('../models/Service');

// ─── JOIN QUEUE ──────────────────────────────────────────────
// POST /api/queue/join
router.post('/join', protect, async (req, res) => {
  try {
    const { serviceId, priority = 'normal' } = req.body;
    const io = req.app.get('io');

    // Check service exists and is active
    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({ message: 'Service not found or inactive' });
    }
    if (service.isPaused) {
      return res.status(400).json({ message: 'Queue is currently paused' });
    }

    // Prevent duplicate: user already in this queue?
    const existing = await Token.findOne({
      user: req.user._id,
      service: serviceId,
      status: { $in: ['waiting', 'serving'] }
    });
    if (existing) {
      return res.status(400).json({
        message: 'You already have an active token for this service',
        token: existing
      });
    }

    // Get or create queue for this service
    let queue = await Queue.findOne({ service: serviceId });
    if (!queue) {
      queue = await Queue.create({ service: serviceId, tokens: [] });
    }

    // Increment token counter on service
    service.lastTokenIssued += 1;
    await service.save();

    const tokenNumber = service.lastTokenIssued;
    const tokenLabel = `${service.name.charAt(0).toUpperCase()}${String(tokenNumber).padStart(3, '0')}`;

    // Count how many are ahead (for position)
    const waitingCount = await Token.countDocuments({
      service: serviceId,
      status: 'waiting'
    });

    const estimatedWait = waitingCount * service.avgServiceTime;

    // Create token
    const token = await Token.create({
      tokenNumber,
      tokenLabel,
      user: req.user._id,
      service: serviceId,
      priority,
      position: waitingCount + 1,
      estimatedWaitTime: estimatedWait
    });

    // Add to queue
    queue.tokens.push(token._id);
    await queue.save();

    // Populate for response
    const populatedToken = await Token.findById(token._id)
      .populate('user', 'name email')
      .populate('service', 'name counterNumber avgServiceTime');

    // Emit socket event to all clients
    io.emit('queue:updated', { serviceId, action: 'joined', token: populatedToken });

    res.status(201).json(populatedToken);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── MY TOKENS ───────────────────────────────────────────────
// GET /api/queue/my-tokens
router.get('/my-tokens', protect, async (req, res) => {
  try {
    const tokens = await Token.find({
      user: req.user._id,
      status: { $in: ['waiting', 'serving'] }
    })
      .populate('service', 'name counterNumber currentToken avgServiceTime isPaused')
      .sort({ createdAt: -1 });

    // Calculate real-time position for each token
    const tokensWithPosition = await Promise.all(tokens.map(async (token) => {
      const aheadCount = await Token.countDocuments({
        service: token.service._id,
        status: 'waiting',
        priority: { $in: ['emergency', 'priority'] },
        createdAt: { $lt: token.createdAt }
      });
      
      const normalAhead = await Token.countDocuments({
        service: token.service._id,
        status: 'waiting',
        priority: 'normal',
        createdAt: { $lt: token.createdAt }
      });

      const totalAhead = aheadCount + normalAhead;
      const estimatedWait = totalAhead * (token.service.avgServiceTime || 5);

      return {
        ...token.toObject(),
        position: totalAhead + 1,
        estimatedWaitTime: estimatedWait
      };
    }));

    res.json(tokensWithPosition);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── CANCEL TOKEN ────────────────────────────────────────────
// PUT /api/queue/cancel/:tokenId
router.put('/cancel/:tokenId', protect, async (req, res) => {
  try {
    const io = req.app.get('io');
    const token = await Token.findOne({
      _id: req.params.tokenId,
      user: req.user._id
    });

    if (!token) {
      return res.status(404).json({ message: 'Token not found' });
    }
    if (token.status !== 'waiting') {
      return res.status(400).json({ message: 'Cannot cancel — token is already being served or completed' });
    }

    token.status = 'cancelled';
    await token.save();

    // Remove from queue
    await Queue.updateOne(
      { service: token.service },
      { $pull: { tokens: token._id } }
    );

    io.emit('queue:updated', {
      serviceId: token.service.toString(),
      action: 'cancelled',
      tokenId: token._id
    });

    res.json({ message: 'Token cancelled successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET ALL SERVICES ────────────────────────────────────────
// GET /api/queue/services
router.get('/services', async (req, res) => {
  try {
    const services = await Service.find({ isActive: true });
    
    // Add live queue count to each
    const servicesWithCount = await Promise.all(services.map(async (svc) => {
      const waitingCount = await Token.countDocuments({
        service: svc._id,
        status: 'waiting'
      });
      return { ...svc.toObject(), waitingCount };
    }));

    res.json(servicesWithCount);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET QUEUE STATUS for display screen ─────────────────────
// GET /api/queue/display/:serviceId
router.get('/display/:serviceId', async (req, res) => {
  try {
    const service = await Service.findById(req.params.serviceId);
    if (!service) return res.status(404).json({ message: 'Service not found' });

    const serving = await Token.findOne({
      service: req.params.serviceId,
      status: 'serving'
    }).populate('user', 'name');

    const nextUp = await Token.find({
      service: req.params.serviceId,
      status: 'waiting'
    })
      .sort({ priority: -1, createdAt: 1 })
      .limit(5)
      .populate('user', 'name');

    res.json({ service, serving, nextUp });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;