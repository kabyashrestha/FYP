const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  // Google OAuth (optional)
  googleId: { type: String, unique: true, sparse: true },
  
  // Auth fields
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  phone: { type: String },
  avatar: { type: String },
  
  // Role: user, admin, or vendor
  role: { 
    type: String, 
    enum: ["user", "admin", "vendor"], 
    default: "user" 
  },
  isBlocked: { type: Boolean, default: false },
  
  // Vendor-specific fields
  vendorInfo: {
    businessName: { type: String },
    businessAddress: { type: String },
    idNumber: { type: String }, // citizenship, license, or passport number
    documents: [{
      name: { type: String },
      url: { type: String },
      uploadedAt: { type: Date, default: Date.now }
    }],
    verificationStatus: { 
      type: String, 
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending"
    },
    verificationNote: { type: String },
    verifiedAt: { type: Date }
  },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", userSchema);
