const express = require("express");
const path = require("path");
const cors = require("cors");
const passport = require("passport");
const setupPassport = require("./config/passport");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const venueRoutes = require("./routes/venueRoutes");
const vendorRoutes = require("./routes/vendorRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const chatRoutes = require("./routes/chatRoutes");
const supportChatRoutes = require("./routes/supportChatRoutes");
const contactRoutes = require("./routes/contactRoutes");
const { register, login } = require("./controllers/authController");

const app = express();

// Setup Google OAuth
setupPassport();

// Static uploads (vendor documents, etc.)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Middleware
app.use(cors({ 
  origin: [
    process.env.CLIENT_URL || "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5003",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5003"
  ],
  credentials: true 
}));
app.use(passport.initialize());
// Vendor venue create/update can include many base64 images; default 100kb drops the body so fields at the end (e.g. partyTypes) never save.
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Routes
app.get("/", (req, res) => {
  res.send("Lumina Server Running...");
});

// Auth routes
app.post("/register", register);
app.post("/login", login);
app.use("/auth", authRoutes);

// Public venue routes (website)
app.use("/api/venues", venueRoutes);

// Vendor routes (JWT required): apply
app.use("/api/vendor", vendorRoutes);

// Public booking (create) - optional auth
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/contact", contactRoutes);

// Real-time chat APIs
app.use("/api/chat", chatRoutes);
console.log("Mounted chat routes at /api/chat");

// Global support chat APIs (admin <-> users)
app.use("/api/support", supportChatRoutes);

// Admin API routes (protected)
//This line connect all the admin endpoints to the adminRoutes file
app.use("/api/admin", adminRoutes);

module.exports = app;