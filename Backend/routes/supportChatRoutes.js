const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  createOrGetMySupportThread,
  listSupportThreads,
  listSupportThreadMessages,
} = require("../controllers/supportChatController");

const router = express.Router();

router.post("/threads/me", authMiddleware, createOrGetMySupportThread);
router.get("/threads", authMiddleware, listSupportThreads);
router.get("/threads/:threadId/messages", authMiddleware, listSupportThreadMessages);

module.exports = router;

