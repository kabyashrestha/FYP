const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  venue: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Venue",
    required: true 
  },
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User"
  },
  
  eventDate: { type: Date, required: true },
  eventType: { type: String },
  /** Customer-selected party type (must be one of the venue's offered types). */
  partyType: { type: String, trim: true },
  guestCount: { type: Number },
  checkInTime: { type: String },
  checkOutTime: { type: String },
  selectedRoomType: { type: String },
  roomPrice: { type: Number },

  selectedMenu: { type: String },
  menuPrice: { type: Number },
  totalFoodCost: { type: Number },
  
  contactName: { type: String, required: true },
  contactPhone: { type: String, required: true },
  contactEmail: { type: String },
  
  totalAmount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ["pending", "confirmed", "cancelled", "completed"],
    default: "pending"
  },
  
  specialRequests: { type: String },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Booking", bookingSchema);
