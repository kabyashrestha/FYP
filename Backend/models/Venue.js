const mongoose = require("mongoose");

const venueSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  address: { type: String, required: true },
  city: { type: String, required: true },
  
  category: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "VenueCategory",
    required: true 
  },
  vendor: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User",
    required: true 
  },
  
  capacity: { type: Number, required: true },
  pricePerDay: { type: Number, required: true },
  images: [{ type: String }],
  amenities: [{ type: String }],
  
  isActive: { type: Boolean, default: true },
  isApproved: { type: Boolean, default: false },
  
  contactPhone: { type: String },
  contactEmail: { type: String },

  mapLink: { type: String },

  menu: [{
    menuName: { type: String, required: true },
    menuPrice: { type: Number, required: true, min: 0 },
  }],
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Venue", venueSchema);
