require("dotenv").config({ quiet: true });
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "lumina_fallback_secret_2024";

// Allow development admin token (used by frontend fallback login)
// so admin can access support chat APIs.
const DEV_ADMIN_TOKEN = "admin-jwt-token";

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  if (token === DEV_ADMIN_TOKEN) {
    try {
      const User = require("../models/User");
      const email = "kabya1@gmail.com";

      return Promise.resolve()
        .then(async () => {
          let user = await User.findOne({ email });
          if (!user) {
            user = await User.create({ name: "Kabya Admin", email, role: "admin" });
          } else if (user.role !== "admin") {
            user.role = "admin";
            await user.save();
          }
          req.user = {
            id: String(user._id),
            email: user.email,
            name: user.name,
            role: "admin",
          };
          next();
        })
        .catch(() => {
          req.user = { id: "dev-admin", email, name: "Kabya Admin", role: "admin" };
          next();
        });
    } catch (e) {
      req.user = { id: "dev-admin", email: "kabya1@gmail.com", name: "Kabya Admin", role: "admin" };
      return next();
    }
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

module.exports = authMiddleware;
