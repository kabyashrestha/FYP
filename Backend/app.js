const express = require("express");
const cors = require("cors");
const passport = require("passport");
const setupPassport = require("./config/passport");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const venueRoutes = require("./routes/venueRoutes");
const { register, login } = require("./controllers/authController");

const app = express();

// Setup Google OAuth
setupPassport();

// Middleware
app.use(cors({ 
  origin: [
    process.env.CLIENT_URL || "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5003"
  ],
  credentials: true 
}));
app.use(passport.initialize());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

// Admin API routes (protected)
//This line connect all the admin endpoints to the adminRoutes file
app.use("/api/admin", adminRoutes);

module.exports = app;