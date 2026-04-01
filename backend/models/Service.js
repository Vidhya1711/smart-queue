// ============================================================
// SERVICE MODEL — e.g. "Bank Counter 1", "Doctor Room A"
// ============================================================
const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: String,
  avgServiceTime: {
    type: Number,   // in minutes
    default: 5
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isPaused: {
    type: Boolean,
    default: false
  },
  counterNumber: {
    type: Number,
    required: true
  },
  currentToken: {
    type: Number,
    default: 0
  },
  lastTokenIssued: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);