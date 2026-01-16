import React, { useState } from "react";
import { MessageSquare, X } from "lucide-react";

const ChatBox = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(["Hi there! How can we help you?"]);
  const [input, setInput] = useState("");

  const getGreeting = () => {
    const currentHour = new Date().getHours();
    if (currentHour < 12) {
      return "Good Morning!";
    } else if (currentHour < 18) {
      return "Good Afternoon!";
    } else {
      return "Good Evening!";
    }
  };

  const handleSend = () => {
    if (input.trim() !== "") {
      // Add the user's message
      setMessages([...messages, input]);

      // Add the auto message
      const greetingMessage = `${getGreeting()} "Welcome to Lumina! Explore our stunning venues and book your perfect event space. We're excited to help and make your special occasion unforgettable!". For the more information and for confirming venue or for any doubt please free to contact us at: +977 015708624, +977 9823567645`;
      setMessages((prevMessages) => [...prevMessages, greetingMessage]);

      setInput("");
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] hover:from-[#1E3A8A] hover:to-[#059669] text-white p-4 rounded-full shadow-lg transition duration-300"
          aria-label="Open chat"
        >
          <MessageSquare className="w-6 h-6" />
        </button>
      )}

      {/* Chat Box Popup */}
      {open && (
        <div className="w-80 bg-white rounded-xl shadow-2xl flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white px-4 py-3 flex items-center justify-between rounded-t-xl">
            <span className="font-semibold">Lumina Support</span>
            <button onClick={() => setOpen(false)} aria-label="Close chat">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="p-4 h-64 overflow-y-auto space-y-2">
            {messages.map((msg, index) => (
              <div key={index} className="text-sm bg-gray-100 px-3 py-2 rounded-md text-left text-gray-800">
                {msg}
              </div>
            ))}
          </div>

          {/* Input Area */}
          <div className="flex items-center px-3 py-2 border-t bg-gray-50">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-grow p-2 rounded border border-gray-300 text-sm focus:outline-none"
            />
            <button
              onClick={handleSend}
              className="ml-2 px-4 py-2 bg-[#9b1313] text-white rounded hover:bg-red-700 transition"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatBox;
