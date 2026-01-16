require("dotenv").config({ quiet: true });
const jwt = require("jsonwebtoken");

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
    req.user = { id: "dev-admin", email: "kabya1@gmail.com", name: " Admin", role: "admin" };
    return next();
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
