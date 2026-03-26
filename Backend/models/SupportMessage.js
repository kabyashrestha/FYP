const mongoose = require("mongoose");

const supportMessageSchema = new mongoose.Schema(
  {
    thread: { type: mongoose.Schema.Types.ObjectId, ref: "SupportThread", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  },
  { timestamps: true }
);

supportMessageSchema.index({ thread: 1, createdAt: -1 });

module.exports = mongoose.model("SupportMessage", supportMessageSchema);

