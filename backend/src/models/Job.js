const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['ORDER_CONFIRMATION_EMAIL', 'LOW_STOCK_ALERT', 'INVENTORY_REPORT'],
      required: true
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    attempts: {
      type: Number,
      default: 0
    },
    result: {
      type: String,
      default: ''
    },
    processedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, createdAt: 1 });

module.exports = mongoose.model('Job', jobSchema);