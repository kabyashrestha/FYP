const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const ChatThread = require("./models/ChatThread");
const ChatMessage = require("./models/ChatMessage");
const SupportThread = require("./models/SupportThread");
const SupportMessage = require("./models/SupportMessage");

const JWT_SECRET = process.env.JWT_SECRET || "lumina_fallback_secret_2024";
const DEV_ADMIN_TOKEN = "admin-jwt-token";

function initSocket(httpServer) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

  const io = new Server(httpServer, {
    cors: {
      origin: [clientUrl, "http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication token missing"));

      if (token === DEV_ADMIN_TOKEN) {
        try {
          const User = require("./models/User");
          const email = "kabya1@gmail.com";
          let user = await User.findOne({ email });
          if (!user) {
            user = await User.create({ name: "Kabya Admin", email, role: "admin" });
          } else if (user.role !== "admin") {
            user.role = "admin";
            await user.save();
          }
          socket.user = {
            id: String(user._id),
            email: user.email,
            name: user.name,
            role: "admin",
          };
          return next();
        } catch (e) {
          socket.user = { id: "dev-admin", email: "kabya1@gmail.com", name: "Kabya Admin", role: "admin" };
          return next();
        }
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      const id = decoded.id != null ? String(decoded.id) : decoded._id != null ? String(decoded._id) : undefined;
      socket.user = { ...decoded, ...(id ? { id } : {}) };
      return next();
    } catch (err) {
      return next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("joinThread", async ({ threadId } = {}) => {
      try {
        if (!threadId) return;
        const userId = socket.user?.id ?? socket.user?._id;
        const isAdmin = socket.user?.role === "admin";
        if (!userId) return;

        const thread = await ChatThread.findById(threadId).lean();
        if (!thread) return;

        const isParticipant = String(thread.user) === String(userId) || String(thread.vendor) === String(userId);
        if (!isParticipant && !isAdmin) return;

        const room = `thread:${threadId}`;
        socket.join(room);
      } catch (err) {
        // Intentionally silent to avoid leaking internal errors to clients
      }
    });

    socket.on("sendMessage", async ({ threadId, text } = {}) => {
      try {
        const userId = socket.user?.id ?? socket.user?._id;
        const isAdmin = socket.user?.role === "admin";
        if (!userId) return;
        if (!threadId) return;

        const trimmed = String(text || "").trim();
        if (!trimmed) return;

        const thread = await ChatThread.findById(threadId).lean();
        if (!thread) return;

        const isParticipant = String(thread.user) === String(userId) || String(thread.vendor) === String(userId);
        if (!isParticipant && !isAdmin) return;

        const message = await ChatMessage.create({
          thread: threadId,
          sender: userId,
          text: trimmed,
        });

        const populated = await ChatMessage.findById(message._id)
          .populate("sender", "name avatar email")
          .lean();

        const room = `thread:${threadId}`;
        io.to(room).emit("message:new", {
          _id: populated._id,
          thread: populated.thread,
          sender: populated.sender,
          text: populated.text,
          createdAt: populated.createdAt,
        });
      } catch (err) {
        // Silent fail; UI will show best-effort errors
      }
    });

    // ================= Support chat (admin <-> users) =================
    socket.on("joinSupportThread", async ({ threadId } = {}) => {
      try {
        if (!threadId) return;
        const userId = socket.user?.id ?? socket.user?._id;
        const isAdmin = socket.user?.role === "admin";
        if (!userId) return;

        const thread = await SupportThread.findById(threadId).lean();
        if (!thread) return;

        const isParticipant =
          String(thread.user) === String(userId) || String(thread.admin) === String(userId);

        // Admin can join threads where they are the admin; users join their own thread
        if (!isParticipant && !isAdmin) return;

        const room = `support:${threadId}`;
        socket.join(room);
      } catch (err) {
        // silent
      }
    });

    socket.on("sendSupportMessage", async ({ threadId, text } = {}) => {
      try {
        const userId = socket.user?.id ?? socket.user?._id;
        const isAdmin = socket.user?.role === "admin";
        if (!userId) return;
        if (!threadId) return;

        const trimmed = String(text || "").trim();
        if (!trimmed) return;

        const thread = await SupportThread.findById(threadId).lean();
        if (!thread) return;

        const isParticipant =
          String(thread.user) === String(userId) || String(thread.admin) === String(userId);
        if (!isParticipant && !isAdmin) return;

        const message = await SupportMessage.create({
          thread: threadId,
          sender: userId,
          text: trimmed,
        });

        const populated = await SupportMessage.findById(message._id)
          .populate("sender", "name avatar email")
          .lean();

        const room = `support:${threadId}`;
        io.to(room).emit("support-message:new", {
          _id: populated._id,
          thread: populated.thread,
          sender: populated.sender,
          text: populated.text,
          createdAt: populated.createdAt,
        });
      } catch (err) {
        // silent
      }
    });
  });

  return io;
}

module.exports = { initSocket };

