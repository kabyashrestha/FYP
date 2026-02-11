const mongoose = require("mongoose");

// Vendors collection: one document per approved vendor, linked to User by userId.
// The vendor id used in Venue.vendor is the User's _id (same as this userId).
const vendorSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },
  fullName: { type: String, required: true },
  businessName: { type: String, required: true },
  idNumber: { type: String, required: true },
  documentImagePath: { type: String },
  status: {
    type: String,
    enum: ["approved", "suspended", "rejected"],
    default: "approved",
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Vendor", vendorSchema);
