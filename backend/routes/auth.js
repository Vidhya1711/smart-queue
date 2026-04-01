// ============================================================
// AUTH ROUTES — Register, Login, QR Login
// ============================================================
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs'); // ✅ added
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Helper: generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// ─── REGISTER ───────────────────────────────────────────────
// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const qrToken = uuidv4();

    const user = await User.create({
      name,
      email,
      password,
      phone,
      qrToken
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      qrToken: user.qrToken,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── LOGIN (FIXED) ───────────────────────────────────────────
// POST /api/auth/login
// ─── LOGIN ───────────────────────────────────────────────────
// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // ✅ FIXED — compare directly with bcrypt instead of matchPassword method
    const bcrypt = require('bcryptjs');
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      qrToken: user.qrToken,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── QR LOGIN ────────────────────────────────────────────────
router.post('/qr-login', async (req, res) => {
  try {
    const { qrData } = req.body;

    let parsed;
    try {
      parsed = JSON.parse(qrData);
    } catch {
      parsed = { token: qrData };
    }

    if (parsed.type === 'location') {
      const Location = require('../models/Location');
      const location = await Location.findOne({ qrToken: parsed.locationToken })
        .populate('services');

      if (!location) {
        return res.status(404).json({ message: 'Location not found' });
      }

      return res.json({ type: 'location', location });
    }

    const user = await User.findOne({ qrToken: parsed.token || parsed });

    if (!user) {
      return res.status(404).json({ message: 'User QR not recognized' });
    }

    res.json({
      type: 'user',
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      qrToken: user.qrToken,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET PROFILE ─────────────────────────────────────────────
router.get('/profile', protect, async (req, res) => {
  res.json(req.user);
});

module.exports = router;