import React, { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";

const API_CHAT = "/api/chat";
const API_SUPPORT = "/api/support";
const SOCKET_URL = "http://127.0.0.1:3001";

const FALLBACK_AVATAR =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' rx='16' fill='%231E40AF'/%3E%3Ctext x='50%25' y='56%25' text-anchor='middle' font-family='Arial' font-size='26' fill='white'%3EU%3C/text%3E%3C/svg%3E";

/** @param {{ threadId: string, currentUser: object, variant?: 'venue' | 'support' }} props */
const LiveChatPanel = ({ threadId, currentUser, variant = "venue" }) => {
  const isSupport = variant === "support";
  const currentUserId = currentUser?.id;
  const token = sessionStorage.getItem("token");

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [socketError, setSocketError] = useState("");

  const socketRef = useRef(null);

  const fetchMessages = useMemo(() => {
    if (!threadId) return null;
    const base = isSupport ? API_SUPPORT : API_CHAT;
    const limit = isSupport ? 100 : 50;
    return async () => {
      const res = await fetch(`${base}/threads/${threadId}/messages?limit=${limit}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to load messages");
      return Array.isArray(data.messages) ? data.messages : [];
    };
  }, [threadId, token, isSupport]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!threadId || !token) {
        setMessages([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setSocketError("");
        const initial = await fetchMessages?.();
        if (cancelled) return;
        setMessages(initial);
      } catch (e) {
        if (!cancelled) setSocketError(e?.message || "Failed to load chat");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [threadId, fetchMessages, token]);

  useEffect(() => {
    if (!threadId || !token || !currentUserId) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket"],
    });

    socketRef.current = socket;

    socket.on("connect_error", (err) => {
      setSocketError(err?.message || "Socket connection failed");
    });

    socket.on("connect", () => {
      if (isSupport) {
        socket.emit("joinSupportThread", { threadId });
      } else {
        socket.emit("joinThread", { threadId });
      }
    });

    const onNew = (payload) => {
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(payload?._id))) return prev;
        return [...prev, payload];
      });
    };

    if (isSupport) {
      socket.on("support-message:new", onNew);
    } else {
      socket.on("message:new", onNew);
    }

    return () => {
      if (isSupport) socket.off("support-message:new", onNew);
      else socket.off("message:new", onNew);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [threadId, token, currentUserId, isSupport]);

  const handleSend = async () => {
    if (!threadId || !text.trim()) return;
    if (!socketRef.current) return;

    const nextText = text.trim();
    setSending(true);
    setText("");
    try {
      if (isSupport) {
        socketRef.current.emit("sendSupportMessage", { threadId, text: nextText });
      } else {
        socketRef.current.emit("sendMessage", { threadId, text: nextText });
      }
    } finally {
      setSending(false);
    }
  };

  if (!threadId) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-gray-100">
        <p className="text-gray-600">Chat is preparing…</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-2xl font-bold text-gray-900">{isSupport ? "Support chat" : "Live Chat"}</h3>
      </div>

      {socketError && (
        <p className="mb-3 text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-lg text-sm">
          {socketError}
        </p>
      )}

      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="h-64 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {loading ? (
            <div className="text-sm text-gray-600">Loading messages…</div>
          ) : messages.length === 0 ? (
            <div className="text-sm text-gray-600">No messages yet. Say hello!</div>
          ) : (
            messages.map((m) => {
              const mine = String(m.sender?._id || m.sender) === String(currentUserId);
              return (
                <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-xl p-3 text-sm ${mine ? "bg-[#10B981] text-white" : "bg-white text-gray-800 border border-gray-200"}`}>
                    <div className="font-semibold text-xs mb-1 opacity-90">
                      {mine ? "You" : m.sender?.name || "User"}
                    </div>
                    <div className="whitespace-pre-wrap">{m.text}</div>
                    {m.createdAt && (
                      <div className={`mt-2 text-[11px] opacity-80 ${mine ? "text-white" : "text-gray-500"}`}>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3 bg-white border-t border-gray-200 flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend();
            }}
            placeholder="Type a message…"
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#1E40AF]"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!text.trim() || sending}
            className="px-4 py-2 rounded-lg font-semibold bg-[#1E40AF] text-white hover:opacity-90 disabled:opacity-50 transition"
          >
            {sending ? "Sending…" : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LiveChatPanel;

