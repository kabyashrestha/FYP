jest.mock("../models/Venue");
jest.mock("../models/ChatThread");
jest.mock("../models/ChatMessage");
jest.mock("../models/SupportThread");
jest.mock("../models/SupportMessage");
jest.mock("../models/User");
jest.mock("jsonwebtoken");
jest.mock("socket.io");

const Venue = require("../models/Venue");
const ChatThread = require("../models/ChatThread");
const ChatMessage = require("../models/ChatMessage");
const SupportThread = require("../models/SupportThread");
const SupportMessage = require("../models/SupportMessage");
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { Server: SocketIOServer } = require("socket.io");

const {
  createThreadByVenue,
  listThreads,
  listThreadMessages,
} = require("../controllers/chatController");

const {
  createOrGetMySupportThread,
  listSupportThreads,
  listSupportThreadMessages,
} = require("../controllers/supportChatController");

function chainQuery(finalValue) {
  const q = {};
  q.sort = jest.fn(() => q);
  q.populate = jest.fn(() => q);
  q.limit = jest.fn(() => q);
  q.lean = jest.fn().mockResolvedValue(finalValue);
  q.then = (onFulfilled, onRejected) =>
    Promise.resolve(finalValue).then(onFulfilled, onRejected);
  return q;
}

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("live chat — chatController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createThreadByVenue", () => {
    it("returns 400 when venueId is missing", async () => {
      const req = { params: {}, user: { id: "u1" } };
      const res = mockRes();
      await createThreadByVenue(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 401 when user is not authenticated", async () => {
      const req = { params: { venueId: "v1" }, user: undefined };
      const res = mockRes();
      await createThreadByVenue(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns 404 when venue does not exist", async () => {
      Venue.findById = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(null),
        }),
      });
      const req = { params: { venueId: "v1" }, user: { id: "u1" } };
      const res = mockRes();
      await createThreadByVenue(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns 400 when venue has no vendor", async () => {
      Venue.findById = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ _id: "v1", vendor: null }),
        }),
      });
      const req = { params: { venueId: "v1" }, user: { id: "u1" } };
      const res = mockRes();
      await createThreadByVenue(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns threadId and vendorId on success", async () => {
      Venue.findById = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ _id: "venue1", vendor: "vendor99" }),
        }),
      });
      ChatThread.findOneAndUpdate = jest.fn().mockResolvedValue({ _id: "thread88" });

      const req = { params: { venueId: "venue1" }, user: { id: "u1" } };
      const res = mockRes();
      await createThreadByVenue(req, res);

      expect(ChatThread.findOneAndUpdate).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ threadId: "thread88", vendorId: "vendor99" });
    });
  });

  describe("listThreads", () => {
    it("returns 401 when not authenticated", async () => {
      const req = { user: undefined };
      const res = mockRes();
      await listThreads(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("lists threads for a normal user with latestMessage summary", async () => {
      const t1 = {
        _id: "t1",
        venue: { name: "Hall" },
        user: { name: "Buyer" },
        vendor: { name: "Seller" },
      };
      const threads = [t1];
      ChatThread.find = jest.fn(() => chainQuery(threads));
      const latest = {
        _id: "m1",
        thread: "t1",
        sender: "u1",
        text: "hi",
        createdAt: new Date("2026-01-01"),
      };
      ChatMessage.find = jest.fn(() => chainQuery([latest]));

      const req = { user: { id: "u1", role: "user" } };
      const res = mockRes();
      await listThreads(req, res);

      expect(ChatThread.find).toHaveBeenCalledWith({
        $or: [{ user: "u1" }, { vendor: "u1" }],
      });
      expect(res.json.mock.calls[0][0].threads[0].latestMessage.text).toBe("hi");
    });

    it("admin query does not restrict by user/vendor", async () => {
      ChatThread.find = jest.fn(() => chainQuery([]));
      ChatMessage.find = jest.fn(() => chainQuery([]));

      const req = { user: { id: "admin1", role: "admin" } };
      const res = mockRes();
      await listThreads(req, res);

      expect(ChatThread.find).toHaveBeenCalledWith({});
      expect(res.json).toHaveBeenCalledWith({ threads: [] });
    });
  });

  describe("listThreadMessages", () => {
    it("returns 403 for non-participant non-admin", async () => {
      ChatThread.findById = jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: "t1",
          user: "other",
          vendor: "v2",
        }),
      });

      const req = { params: { threadId: "t1" }, query: {}, user: { id: "intruder" } };
      const res = mockRes();
      await listThreadMessages(req, res);
      expect(res.status).toHaveBeenCalledWith(403);
    });

    it("allows admin to read messages and clamps limit", async () => {
      ChatThread.findById = jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: "t1",
          user: "u1",
          vendor: "v1",
        }),
      });
      const msgs = [
        { _id: "m2", thread: "t1", sender: {}, text: "second", createdAt: new Date(2) },
        { _id: "m1", thread: "t1", sender: {}, text: "first", createdAt: new Date(1) },
      ];
      ChatMessage.find = jest.fn(() => chainQuery(msgs));

      const req = { params: { threadId: "t1" }, query: { limit: "999" }, user: { id: "admin1", role: "admin" } };
      const res = mockRes();
      await listThreadMessages(req, res);

      expect(ChatMessage.find).toHaveBeenCalledWith({ thread: "t1" });
      const limitFn = ChatMessage.find.mock.results[0].value.limit;
      expect(limitFn).toHaveBeenCalledWith(100);
      const body = res.json.mock.calls[0][0];
      expect(body.messages.map((m) => m.text)).toEqual(["first", "second"]);
    });
  });
});

describe("live chat — supportChatController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createOrGetMySupportThread", () => {
    it("returns 400 for admin users", async () => {
      const req = { user: { id: "a1", role: "admin" } };
      const res = mockRes();
      await createOrGetMySupportThread(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("creates thread when admin user exists", async () => {
      User.findOne = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ _id: "adminX" }),
        }),
      });
      SupportThread.findOneAndUpdate = jest.fn().mockResolvedValue({
        _id: "st1",
        admin: "adminX",
      });

      const req = { user: { id: "u1", role: "user" } };
      const res = mockRes();
      await createOrGetMySupportThread(req, res);

      expect(res.json).toHaveBeenCalledWith({ threadId: "st1", adminId: "adminX" });
    });
  });

  describe("listSupportThreads", () => {
    it("admin sees threads where they are admin agent", async () => {
      SupportThread.find = jest.fn(() => chainQuery([]));
      SupportMessage.find = jest.fn(() => chainQuery([]));

      const req = { user: { id: "admin1", role: "admin" } };
      const res = mockRes();
      await listSupportThreads(req, res);

      expect(SupportThread.find).toHaveBeenCalledWith({ admin: "admin1" });
    });

    it("user sees only their support thread", async () => {
      SupportThread.find = jest.fn(() => chainQuery([]));
      SupportMessage.find = jest.fn(() => chainQuery([]));

      const req = { user: { id: "u99", role: "user" } };
      const res = mockRes();
      await listSupportThreads(req, res);

      expect(SupportThread.find).toHaveBeenCalledWith({ user: "u99" });
    });
  });

  describe("listSupportThreadMessages", () => {
    it("returns 403 when user is not part of the thread", async () => {
      SupportThread.findById = jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          user: "u1",
          admin: "a1",
        }),
      });

      const req = { params: { threadId: "s1" }, query: {}, user: { id: "stranger" } };
      const res = mockRes();
      await listSupportThreadMessages(req, res);
      expect(res.status).toHaveBeenCalledWith(403);
    });
  });
});

describe("live chat — socket.io handlers", () => {
  let capturedIo;
  let connectionHandler;
  const { initSocket } = require("../socket");

  beforeEach(() => {
    jest.clearAllMocks();
    capturedIo = null;
    connectionHandler = null;

    SocketIOServer.mockImplementation(() => {
      const roomEmit = jest.fn();
      capturedIo = {
        use: jest.fn((mw) => {
          capturedIo.authMiddleware = mw;
        }),
        on: jest.fn((event, fn) => {
          if (event === "connection") connectionHandler = fn;
        }),
        to: jest.fn().mockReturnValue({ emit: roomEmit }),
        __roomEmit: () => roomEmit,
      };
      return capturedIo;
    });

    jwt.verify.mockReturnValue({ id: "user1", role: "vendor" });
  });

  async function connectSocketUser(options = {}) {
    const http = require("http");
    const srv = http.createServer();
    const io = initSocket(srv);

    const socket = {
      handshake: { auth: { token: options.token ?? "real-jwt" } },
      join: jest.fn(),
      on: jest.fn(),
    };
    const next = jest.fn();
    await capturedIo.authMiddleware(socket, next);
    expect(next).toHaveBeenCalledWith();

    connectionHandler(socket);
    return { io, socket };
  }

  it("auth middleware rejects when token is missing", async () => {
    const http = require("http");
    initSocket(http.createServer());
    const sock = { handshake: { auth: {} } };
    const next = jest.fn();
    await capturedIo.authMiddleware(sock, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it("joinThread joins room when user is vendor participant", async () => {
    ChatThread.findById = jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        user: "buyer1",
        vendor: "user1",
      }),
    });

    const { socket } = await connectSocketUser();
    const joinFn = socket.on.mock.calls.find((c) => c[0] === "joinThread")[1];
    await joinFn({ threadId: "t1" });

    expect(socket.join).toHaveBeenCalledWith("thread:t1");
  });

  it("sendMessage persists, populates, and emits message:new", async () => {
    ChatThread.findById = jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        user: "buyer1",
        vendor: "user1",
      }),
    });

    const populated = {
      _id: "msg1",
      thread: "t1",
      sender: { name: "V", email: "v@v" },
      text: "Hello",
      createdAt: new Date(),
    };

    ChatMessage.create = jest.fn().mockResolvedValue({ _id: "msg1" });
    ChatMessage.findById = jest.fn().mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(populated),
      }),
    });

    const { socket } = await connectSocketUser();
    const sendFn = socket.on.mock.calls.find((c) => c[0] === "sendMessage")[1];
    await sendFn({ threadId: "t1", text: " Hello " });

    expect(ChatMessage.create).toHaveBeenCalledWith(expect.objectContaining({
      thread: "t1",
      sender: "user1",
      text: "Hello",
    }));

    const emitMock = capturedIo.__roomEmit();
    expect(emitMock).toHaveBeenCalledWith("message:new", expect.objectContaining({
      text: "Hello",
      _id: "msg1",
    }));
  });

  it("sendSupportMessage emits support-message:new", async () => {
    jwt.verify.mockReturnValue({ id: "u1", role: "user" });
    SupportThread.findById = jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        user: "u1",
        admin: "a1",
      }),
    });

    const populated = {
      _id: "sm1",
      thread: "st1",
      sender: { name: "U" },
      text: "Help",
      createdAt: new Date(),
    };

    SupportMessage.create = jest.fn().mockResolvedValue({ _id: "sm1" });
    SupportMessage.findById = jest.fn().mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(populated),
      }),
    });

    const { socket } = await connectSocketUser();
    const sendFn = socket.on.mock.calls.find((c) => c[0] === "sendSupportMessage")[1];
    await sendFn({ threadId: "st1", text: "Help" });

    const emitMock = capturedIo.__roomEmit();
    expect(emitMock).toHaveBeenCalledWith("support-message:new", expect.objectContaining({
      text: "Help",
    }));
  });
});
