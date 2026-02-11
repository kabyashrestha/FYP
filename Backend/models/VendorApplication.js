const mongoose = require("mongoose");

const vendorApplicationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  fullName: { type: String, required: true },
  hotelOrVenueName: { type: String, required: true },
  idNumber: { type: String, required: true }, // citizenship, license, or passport number
  documentImagePath: { type: String, required: true }, // path from multer upload
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  role: { type: String, enum: ["vendor"], default: "vendor" },
  reviewedAt: { type: Date },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  rejectionNote: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("VendorApplication", vendorApplicationSchema);
