// ============================================================
// LOCATION MODEL — Physical locations that have QR codes
// ============================================================
const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  address: String,
  // QR code data — encoded in the QR image
  qrCode: {
    type: String   // base64 PNG of QR code
  },
  qrToken: {
    type: String,  // unique token embedded in QR
    unique: true
  },
  services: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service'
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Location', locationSchema);