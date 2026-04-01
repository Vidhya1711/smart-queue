// ============================================================
// TOKEN MODEL — Each queue entry is a "token"
// ============================================================
const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
  tokenNumber: {
    type: Number,
    required: true
  },
  // Display label like "A001"
  tokenLabel: {
    type: String,
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true
  },
  status: {
    type: String,
    enum: ['waiting', 'serving', 'completed', 'cancelled', 'no-show'],
    default: 'waiting'
  },
  priority: {
    type: String,
    enum: ['normal', 'priority', 'emergency'],
    default: 'normal'
  },
  // Position in queue (recalculated dynamically)
  position: {
    type: Number,
    default: 0
  },
  estimatedWaitTime: {
    type: Number,   // in minutes
    default: 0
  },
  // Timestamps for performance tracking
  issuedAt: {
    type: Date,
    default: Date.now
  },
  calledAt: Date,
  completedAt: Date,
  notes: String,
  isWalkIn: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('Token', tokenSchema);