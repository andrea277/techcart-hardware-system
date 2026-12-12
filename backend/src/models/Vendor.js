const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    companyName: {
      type: String,
      required: true,
      trim: true
    },
    warehouseCity: {
      type: String,
      required: true,
      trim: true
    },
    contactEmail: {
      type: String,
      required: true,
      trim: true
    },
    isVerified: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

vendorSchema.index({ companyName: 1 });
vendorSchema.index({ warehouseCity: 1 });

module.exports = mongoose.model('Vendor', vendorSchema);