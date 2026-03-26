const SupportThread = require("../models/SupportThread");
const SupportMessage = require("../models/SupportMessage");
const User = require("../models/User");

// POST /api/support/threads/me
// Creates/returns a support thread between the current user and an admin.
const createOrGetMySupportThread = async (req, res) => {
  try {
    const userId = req.user?.id ?? req.user?._id;
    if (!userId) return res.status(401).json({ message: "Authentication required" });

    const isAdmin = req.user?.role === "admin";

    if (isAdmin) {
      return res.status(400).json({ message: "Admin should fetch threads instead" });
    }

    let adminUser = await User.findOne({ role: "admin" }).select("_id").lean();
    if (!adminUser) {
      // Ensure dev/admin always exists so threads can be created even before adminMiddleware runs.
      adminUser = await User.create({
        name: "Kabya Admin",
        email: "kabya1@gmail.com",
        role: "admin",
      });
      adminUser = { _id: adminUser._id };
    }

    const thread = await SupportThread.findOneAndUpdate(
      { user: userId, admin: adminUser._id },
      { $setOnInsert: { user: userId, admin: adminUser._id } },
      { new: true, upsert: true }
    );

    res.json({ threadId: thread._id, adminId: thread.admin });
  } catch (err) {
    console.error("createOrGetMySupportThread error:", err);
    res.status(500).json({ message: err?.message || "Error creating support thread" });
  }
};

// GET /api/support/threads
// Admin: list all threads.
// User: list only their thread (admin agent).
const listSupportThreads = async (req, res) => {
  try {
    const userId = req.user?.id ?? req.user?._id;
    if (!userId) return res.status(401).json({ message: "Authentication required" });

    const isAdmin = req.user?.role === "admin";

    const query = isAdmin ? { admin: userId } : { user: userId };

    const threads = await SupportThread.find(query)
      .sort({ updatedAt: -1 })
      .populate("user", "name email avatar")
      .populate("admin", "name email avatar");

    const threadIds = threads.map((t) => t._id);
    const latestMessages = await SupportMessage.find({ thread: { $in: threadIds } })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const latestByThread = {};
    for (const m of latestMessages) {
      if (!latestByThread[String(m.thread)]) latestByThread[String(m.thread)] = m;
    }

    const result = threads.map((t) => {
      const latest = latestByThread[String(t._id)];
      return {
        _id: t._id,
        user: t.user,
        admin: t.admin,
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
    console.error("listSupportThreads error:", err);
    res.status(500).json({ message: err?.message || "Error listing support threads" });
  }
};

// GET /api/support/threads/:threadId/messages
const listSupportThreadMessages = async (req, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.user?.id ?? req.user?._id;
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));

    if (!threadId) return res.status(400).json({ message: "threadId is required" });
    if (!userId) return res.status(401).json({ message: "Authentication required" });

    const thread = await SupportThread.findById(threadId).lean();
    if (!thread) return res.status(404).json({ message: "Thread not found" });

    const isParticipant = String(thread.user) === String(userId) || String(thread.admin) === String(userId);
    if (!isParticipant) return res.status(403).json({ message: "Not allowed" });

    const messages = await SupportMessage.find({ thread: threadId })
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
    console.error("listSupportThreadMessages error:", err);
    res.status(500).json({ message: err?.message || "Error listing support messages" });
  }
};

module.exports = {
  createOrGetMySupportThread,
  listSupportThreads,
  listSupportThreadMessages,
};

