const path = require("path");

const ROOM_TYPE_KEYS = ["single", "double", "twin", "triple", "deluxe", "executive", "suite"];

// Store path relative to uploads dir for static serving: vendor-documents/filename
function getRelativeDocPath(fullPath) {
  const base = path.basename(fullPath);
  return `vendor-documents/${base}`;
}

function normalizeRoomPricing(val) {
  let source = val;
  if (typeof val === "string") {
    try {
      source = JSON.parse(val);
    } catch (_) {
      source = {};
    }
  }
  if (!source || typeof source !== "object" || Array.isArray(source)) return {};
  const normalized = {};
  for (const key of ROOM_TYPE_KEYS) {
    normalized[key] = Math.max(0, Number(source[key]) || 0);
  }
  return normalized;
}

function getLowestRoomPrice(roomPricing = {}) {
  const prices = ROOM_TYPE_KEYS.map((key) => Math.max(0, Number(roomPricing[key]) || 0)).filter((p) => p > 0);
  if (prices.length === 0) return 0;
  return Math.min(...prices);
}

module.exports = {
  ROOM_TYPE_KEYS,
  getRelativeDocPath,
  normalizeRoomPricing,
  getLowestRoomPrice,
};
