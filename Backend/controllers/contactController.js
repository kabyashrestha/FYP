const ContactMessage = require("../models/ContactMessage");

const submitContactMessage = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const message = String(req.body?.message || "").trim();

    if (!name || !email || !message) {
      return res.status(400).json({ message: "Name, email and message are required" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }

    const saved = await ContactMessage.create({ name, email, message });
    return res.status(201).json({ message: "Message sent successfully", contactMessage: saved });
  } catch (error) {
    console.error("submitContactMessage error:", error);
    return res.status(500).json({ message: "Failed to send message" });
  }
};

module.exports = {
  submitContactMessage,
};
