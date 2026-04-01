// ============================================================
// QUEUE MODEL — Tracks the live state of each service queue
// ============================================================
const mongoose = require('mongoose');

const queueSchema = new mongoose.Schema({
  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true,
    unique: true
  },
  tokens: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Token'
  }],
  currentServing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Token',
    default: null
  },
  totalServedToday: {
    type: Number,
    default: 0
  },
  isPaused: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('Queue', queueSchema);