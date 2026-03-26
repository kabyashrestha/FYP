const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  createThreadByVenue,
  listThreads,
  listThreadMessages,
} = require("../controllers/chatController");

const router = express.Router();

router.post("/threads/by-venue/:venueId", authMiddleware, createThreadByVenue);
router.get("/threads", authMiddleware, listThreads);
router.get("/threads/:threadId/messages", authMiddleware, listThreadMessages);

module.exports = router;

