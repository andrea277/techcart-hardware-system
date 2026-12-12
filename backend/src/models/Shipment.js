const mongoose = require('mongoose');

const trackingEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    location: { type: String, required: true },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true
    },
    trackingCode: {
      type: String,
      required: true,
      unique: true
    },
    status: {
      type: String,
      enum: ['queued', 'picking', 'packed', 'dispatched', 'in_transit', 'delivered'],
      default: 'queued'
    },
    events: {
      type: [trackingEventSchema],
      default: []
    }
  },
  { timestamps: true }
);

shipmentSchema.index({ order: 1 });
shipmentSchema.index({ vendor: 1, status: 1 });
shipmentSchema.index({ trackingCode: 1 }, { unique: true });

module.exports = mongoose.model('Shipment', shipmentSchema);