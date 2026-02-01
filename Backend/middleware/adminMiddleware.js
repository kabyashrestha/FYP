require("dotenv").config({ quiet: true });
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "lumina_fallback_secret_2024";

// Development admin token for testing (when DB admin not yet created)
const DEV_ADMIN_TOKEN = "admin-jwt-token";

const adminMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  // Allow development admin token for testing
  if (token === DEV_ADMIN_TOKEN) {
    try {
      // Ensure we have a real MongoDB user id for create-venue flows
      const email = "kabya1@gmail.com";
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({ name: "Kabya Admin", email, role: "admin" });
      } else if (user.role !== "admin") {
        user.role = "admin";
        await user.save();
      }

      req.user = { id: String(user._id), email: user.email, name: user.name, role: "admin" };
      return next();
    } catch (e) {
      // If DB is down, fall back to a non-db id (some admin endpoints may not work)
      req.user = { id: "dev-admin", email: "kabya1@gmail.com", name: "Kabya Admin", role: "admin" };
      return next();
    }
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (decoded.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

module.exports = adminMiddleware;
