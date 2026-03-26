const mongoose = require("mongoose");

const chatThreadSchema = new mongoose.Schema(
  {
    venue: { type: mongoose.Schema.Types.ObjectId, ref: "Venue", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // buyer/user
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // venue owner (vendor role)
  },
  { timestamps: true }
);

// A user/vender can have a single thread per venue.
chatThreadSchema.index({ venue: 1, user: 1, vendor: 1 }, { unique: true });

module.exports = mongoose.model("ChatThread", chatThreadSchema);

