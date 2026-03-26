const ChatThread = require("../models/ChatThread");
const ChatMessage = require("../models/ChatMessage");
const Venue = require("../models/Venue");

// POST /api/chat/threads/by-venue/:venueId
// Creates (or returns existing) chat thread between current user and the venue's vendor.
const createThreadByVenue = async (req, res) => {
  try {
    const { venueId } = req.params;
    const userId = req.user?.id ?? req.user?._id;

    if (!venueId) return res.status(400).json({ message: "venueId is required" });
    if (!userId) return res.status(401).json({ message: "Authentication required" });

    const venue = await Venue.findById(venueId).select("vendor").lean();
    if (!venue) return res.status(404).json({ message: "Venue not found" });
    if (!venue.vendor) return res.status(400).json({ message: "Venue vendor not found" });

    const thread = await ChatThread.findOneAndUpdate(
      { venue: venueId, user: userId, vendor: venue.vendor },
      { $setOnInsert: { venue: venueId, user: userId, vendor: venue.vendor } },
      { new: true, upsert: true }
    );

    res.json({ threadId: thread._id, vendorId: venue.vendor });
  } catch (err) {
    console.error("createThreadByVenue error:", err);
    res.status(500).json({ message: err?.message || "Error creating chat thread" });
  }
};

// GET /api/chat/threads
// Lists all threads where current user is either the buyer/user or the vendor.
const listThreads = async (req, res) => {
  try {
    const userId = req.user?.id ?? req.user?._id;
    const isAdmin = req.user?.role === "admin";
    if (!userId) return res.status(401).json({ message: "Authentication required" });

    const threads = await ChatThread.find(
      isAdmin ? {} : { $or: [{ user: userId }, { vendor: userId }] }
    )
      .sort({ updatedAt: -1 })
      .populate("user", "name avatar email")
      .populate("vendor", "name avatar email")
      .populate("venue", "name images city capacity pricePerDay");

    // Latest message per thread
    const latestByThread = {};
    const threadIds = threads.map((t) => t._id);
    const latestMessages = await ChatMessage.find({ thread: { $in: threadIds } })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    for (const m of latestMessages) {
      if (!latestByThread[String(m.thread)]) latestByThread[String(m.thread)] = m;
    }

    const result = threads.map((t) => {
      const latest = latestByThread[String(t._id)];
      return {
        _id: t._id,
        venue: t.venue,
        user: t.user,
        vendor: t.vendor,
        latestMessage: latest
          ? {
              _id: latest._id,
              sender: latest.sender,
              text: latest.text,
              createdAt: latest.createdAt,
            }
          : null,
      };
    });

    res.json({ threads: result });
  } catch (err) {
    console.error("listThreads error:", err);
    res.status(500).json({ message: err?.message || "Error listing chat threads" });
  }
};

// GET /api/chat/threads/:threadId/messages
const listThreadMessages = async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user?.id ?? req.user?._id;
    const isAdmin = req.user?.role === "admin";
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));

    if (!threadId) return res.status(400).json({ message: "threadId is required" });
    if (!userId) return res.status(401).json({ message: "Authentication required" });

    const thread = await ChatThread.findById(threadId).lean();
    if (!thread) return res.status(404).json({ message: "Thread not found" });
    const isParticipant = String(thread.user) === String(userId) || String(thread.vendor) === String(userId);
    if (!isParticipant && !isAdmin) return res.status(403).json({ message: "Not allowed" });

    const messages = await ChatMessage.find({ thread: threadId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("sender", "name avatar email")
      .lean();

    res.json({
      messages: messages
        .slice()
        .reverse()
        .map((m) => ({
          _id: m._id,
          thread: m.thread,
          sender: m.sender,
          text: m.text,
          createdAt: m.createdAt,
        })),
    });
  } catch (err) {
    console.error("listThreadMessages error:", err);
    res.status(500).json({ message: err?.message || "Error listing messages" });
  }
};

module.exports = {
  createThreadByVenue,
  listThreads,
  listThreadMessages,
};

