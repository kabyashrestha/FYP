const path = require("path");
const {
  ROOM_TYPE_KEYS,
  getRelativeDocPath,
  normalizeRoomPricing,
  getLowestRoomPrice,
} = require("../utils/vendorVenueUtils");

describe("getRelativeDocPath", () => {
  it("returns vendor-documents/ plus basename only", () => {
    expect(getRelativeDocPath("/var/uploads/abc-123.jpg")).toBe("vendor-documents/abc-123.jpg");
    const nested = path.join("tmp", "uploads", "license.pdf");
    expect(getRelativeDocPath(nested)).toBe("vendor-documents/license.pdf");
  });
});

describe("normalizeRoomPricing", () => {
  it("returns empty object for null, undefined, and arrays", () => {
    expect(normalizeRoomPricing(null)).toEqual({});
    expect(normalizeRoomPricing(undefined)).toEqual({});
    expect(normalizeRoomPricing([])).toEqual({});
  });

  it("treats invalid JSON string as empty pricing (all known keys at 0)", () => {
    const allZero = Object.fromEntries(ROOM_TYPE_KEYS.map((k) => [k, 0]));
    expect(normalizeRoomPricing("{not json")).toEqual(allZero);
    expect(normalizeRoomPricing("{}")).toEqual(allZero);
  });

  it("parses JSON string input", () => {
    const json = JSON.stringify({ single: 100, double: 200, unknown: 999 });
    const out = normalizeRoomPricing(json);
    expect(out.single).toBe(100);
    expect(out.double).toBe(200);
    expect(out).not.toHaveProperty("unknown");
  });

  it("fills every known room key and coerces negatives to 0", () => {
    const out = normalizeRoomPricing({
      single: -10,
      deluxe: "150",
      suite: NaN,
    });
    expect(ROOM_TYPE_KEYS.every((k) => Object.prototype.hasOwnProperty.call(out, k))).toBe(true);
    expect(out.single).toBe(0);
    expect(out.deluxe).toBe(150);
    expect(out.suite).toBe(0);
  });
});

describe("getLowestRoomPrice", () => {
  it("returns 0 when no positive prices", () => {
    expect(getLowestRoomPrice({})).toBe(0);
    expect(getLowestRoomPrice({ single: 0, double: 0 })).toBe(0);
  });

  it("returns minimum of positive room prices", () => {
    expect(getLowestRoomPrice({ single: 5000, double: 3000, suite: 12000 })).toBe(3000);
  });
});
