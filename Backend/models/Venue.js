const mongoose = require("mongoose");

const roomPricingSchema = new mongoose.Schema(
  {
    single: { type: Number, min: 0, default: 0 },
    double: { type: Number, min: 0, default: 0 },
    twin: { type: Number, min: 0, default: 0 },
    triple: { type: Number, min: 0, default: 0 },
    deluxe: { type: Number, min: 0, default: 0 },
    executive: { type: Number, min: 0, default: 0 },
    suite: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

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
  roomPricing: { type: roomPricingSchema, default: () => ({}) },
  images: [{ type: String }],
  /** Equirectangular 360° image URL or data URL (vendor upload). */
  panoramaImage: { type: String, default: "" },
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

  /** Party / event types this venue can host (vendor-selected). */
  partyTypes: [{ type: String, trim: true }],
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Venue", venueSchema);
