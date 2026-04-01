// ============================================================
// LOCATION ROUTES — Create locations, generate QR codes
// ============================================================
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { protect, adminOnly } = require('../middleware/auth');
const Location = require('../models/Location');
const { generateQRCode } = require('../utils/qrGenerator');

// ─── CREATE LOCATION + GENERATE QR ──────────────────────────
// POST /api/location/create
router.post('/create', protect, adminOnly, async (req, res) => {
  try {
    const { name, address, serviceIds } = req.body;

    const qrToken = uuidv4();
    
    // QR data embeds location token for scanning
    const qrData = JSON.stringify({
      type: 'location',
      locationToken: qrToken,
      name
    });

    const qrCode = await generateQRCode(qrData);

    const location = await Location.create({
      name,
      address,
      qrToken,
      qrCode,
      services: serviceIds || []
    });

    res.status(201).json(location);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET ALL LOCATIONS ───────────────────────────────────────
// GET /api/location
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const locations = await Location.find().populate('services');
    res.json(locations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET SINGLE LOCATION BY QR TOKEN ────────────────────────
// GET /api/location/qr/:qrToken
router.get('/qr/:qrToken', async (req, res) => {
  try {
    const location = await Location.findOne({ qrToken: req.params.qrToken })
      .populate('services');
    if (!location) return res.status(404).json({ message: 'Location not found' });
    res.json(location);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;