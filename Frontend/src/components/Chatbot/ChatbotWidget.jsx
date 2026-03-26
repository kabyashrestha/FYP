import React, { useEffect, useRef, useState } from "react";
import { MessageSquare, X } from "lucide-react";
import { io } from "socket.io-client";
import { useLocation } from "react-router-dom";

const ChatbotWidget = () => {
  const location = useLocation();
  const API_SUPPORT = "/api/support";
  const SOCKET_URL = "http://127.0.0.1:3001";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [threadId, setThreadId] = useState(null);
  const [threads, setThreads] = useState([]);
  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [socketError, setSocketError] = useState("");
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hovering, setHovering] = useState(false);

  const listEndRef = useRef(null);
  const socketRef = useRef(null);

  const currentUser = (() => {
    try {
      const raw = sessionStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const token = sessionStorage.getItem("token");
  const role = currentUser?.role;
  const userId = currentUser?.id;
  const hideOnAuthPages =
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/oauth-success";
  const shouldHideChat = !token || !role || hideOnAuthPages;

  const scrollToLatest = () => {
    try {
      listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    } catch (_) {}
  };

  useEffect(() => {
    if (!open) return;
    scrollToLatest();
  }, [open, messages.length]);

  useEffect(() => {
    if (open) setUnreadCount(0);
  }, [open]);

  // Reset chat UI when auth identity changes.
  useEffect(() => {
    setOpen(false);
    setMessages([]);
    setThreads([]);
    setThreadId(null);
    setSelectedThreadId(null);
    setUnreadCount(0);
    setSocketError("");
  }, [token, userId, role]);

  const fetchMessages = async (targetThreadId) => {
    if (!targetThreadId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_SUPPORT}/threads/${targetThreadId}/messages?limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to load messages");
      setMessages(Array.isArray(data?.messages) ? data.messages : []);
    } finally {
      setLoading(false);
    }
  };

  const fetchThreadSelection = async () => {
    if (!token || !role) return;

    if (role === "admin") {
      const res = await fetch(`${API_SUPPORT}/threads`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.threads)) {
        setThreads(data.threads);
        const first = data.threads[0]?._id || null;
        setSelectedThreadId(first);
        return;
      }
      throw new Error(data?.message || "Failed to load threads");
    }

    // user/customer: create/get their thread
    const res = await fetch(`${API_SUPPORT}/threads/me`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || "Failed to prepare chat thread");
    setThreadId(data?.threadId || null);
    setSelectedThreadId(data?.threadId || null);
  };

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        setSocketError("");
        if (!token || !role) return;

        // For admin, keep threads in sync so new user conversations appear.
        if (role === "admin") {
          const res = await fetch(`${API_SUPPORT}/threads`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && Array.isArray(data?.threads)) {
            const nextThreads = data.threads;
            setThreads(nextThreads);
            const first = nextThreads[0]?._id || null;
            setSelectedThreadId((prev) => {
              if (!first) return null;
              if (prev && nextThreads.some((t) => String(t?._id) === String(prev))) return prev;
              return first;
            });
            return;
          }
          throw new Error(data?.message || "Failed to load threads");
        }

        // For users, create/get their support thread once.
        await fetchThreadSelection();
      } catch (e) {
        if (!cancelled) setSocketError(e?.message || "Failed to prepare chat");
      }
    };

    run();
    return () => {
      cancelled = true;
    };
    // Re-prepare thread when auth role changes.
  }, [token, role]);

  // Admin polling: refresh thread list periodically.
  useEffect(() => {
    if (!token || role !== "admin") return;
    const timer = setInterval(() => {
      fetch(`${API_SUPPORT}/threads`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json().catch(() => ({})))
        .then((data) => {
          if (Array.isArray(data?.threads)) {
            setThreads(data.threads);
            const first = data.threads[0]?._id || null;
            setSelectedThreadId((prev) => {
              if (!first) return null;
              if (prev && data.threads.some((t) => String(t?._id) === String(prev))) return prev;
              return first;
            });
          }
        })
        .catch((e) => {
          setSocketError(e?.message || "Failed to refresh chat threads");
        });
    }, 5000);
    return () => clearInterval(timer);
  }, [token, role]);

  // Load messages whenever a thread is selected
  useEffect(() => {
    if (!selectedThreadId) return;
    fetchMessages(selectedThreadId);
  }, [token, selectedThreadId]);

  // Socket connection (support chat)
  useEffect(() => {
    if (!token || !selectedThreadId) return;

    setSocketError("");
    const socket = io(SOCKET_URL, { auth: { token }, transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect_error", (err) => {
      setSocketError(err?.message || "Socket connection failed");
    });

    socket.on("connect", () => {
      socket.emit("joinSupportThread", { threadId: selectedThreadId });
    });

    socket.on("support-message:new", (payload) => {
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(payload?._id))) return prev;
        return [...prev, payload];
      });
      if (!open) setUnreadCount((c) => c + 1);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedThreadId]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || !selectedThreadId) return;
    if (!socketRef.current || sending) return;

    setSending(true);
    setInput("");
    try {
      socketRef.current.emit("sendSupportMessage", { threadId: selectedThreadId, text: trimmed });
    } finally {
      setSending(false);
    }
  };

  // Hide chat when logged out or on auth pages.
  if (shouldHideChat) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white shadow-xl hover:from-[#1E3A8A] hover:to-[#059669] transition-all duration-200 hover:scale-[1.03]"
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
          aria-label="Open chatbot"
        >
          <MessageSquare className="w-6 h-6" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shadow">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
          {hovering && <span className="sr-only">Chat</span>}
        </button>
      )}

      {/* Chat panel */}
      <div
        className={[
          "absolute bottom-16 right-0",
          "w-[92vw] max-w-sm",
          "origin-bottom-right transition-all duration-200 ease-out",
          open ? "scale-100 opacity-100 translate-y-0 pointer-events-auto" : "scale-95 opacity-0 translate-y-2 pointer-events-none",
        ].join(" ")}
      >
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              <div className="font-semibold leading-tight">
                <div className="text-sm sm:text-base">Lumina Support</div>
                <div className="text-[11px] opacity-90">
                  {role === "admin" ? "Admin Console" : "Online"}
                </div>
                {role === "admin" && threads.length > 0 && (
                  <select
                    value={selectedThreadId || ""}
                    onChange={(e) => setSelectedThreadId(e.target.value)}
                    className="mt-1 w-full text-[11px] bg-white/10 border border-white/20 rounded-lg px-2 py-1 text-white focus:outline-none"
                  >
                    {threads.map((t) => (
                      <option key={t._id} value={t._id} className="text-gray-900">
                        {t.user?.name || t.user?.email || "User"}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
              aria-label="Close chatbot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="h-72 sm:h-80 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {messages.map((m) => {
              const senderId = String(m?.sender?._id || m?.sender?.id || m?.sender || "");
              const mine = userId ? senderId === String(userId) : false;
              return (
                <div key={m._id || m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={[
                      "max-w-[78%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm",
                      mine
                        ? "bg-[#10B981] text-white"
                        : "bg-white text-gray-800 border border-gray-200",
                    ].join(" ")}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-800 border border-gray-200 rounded-2xl px-3 py-2 text-sm shadow-sm">
                  Loading messages…
                </div>
              </div>
            )}

            {socketError && (
              <div className="flex justify-start">
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-3 py-2 text-sm shadow-sm">
                  {socketError}
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 bg-white border-t border-gray-200">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSend();
                }}
                placeholder="Type a message…"
                className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() || sending || !selectedThreadId || !token}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#1E40AF] text-white hover:bg-[#1E3A8A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Send
              </button>
            </div>
            <div className="mt-2 text-[11px] text-gray-400">
              Tip: ask for booking, venues, or support help.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatbotWidget;

