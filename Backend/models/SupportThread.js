const mongoose = require("mongoose");

const supportThreadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // customer
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // admin agent
  },
  { timestamps: true }
);

// One thread per user/admin pair
supportThreadSchema.index({ user: 1, admin: 1 }, { unique: true });

module.exports = mongoose.model("SupportThread", supportThreadSchema);

