const {
  normalizeDateToYYYYMMDD,
  getDateRange,
} = require("../utils/bookingDateUtils");

describe("normalizeDateToYYYYMMDD", () => {
  it("returns first 10 chars for ISO-like date strings", () => {
    expect(normalizeDateToYYYYMMDD("2026-04-15")).toBe("2026-04-15");
    expect(normalizeDateToYYYYMMDD("  2026-04-15T14:00:00Z  ")).toBe("2026-04-15");
  });

  it("parses Date values to UTC YYYY-MM-DD", () => {
    expect(normalizeDateToYYYYMMDD(new Date("2026-06-01T12:00:00.000Z"))).toBe("2026-06-01");
  });

  it("returns null for invalid input", () => {
    expect(normalizeDateToYYYYMMDD("not-a-date")).toBeNull();
    expect(normalizeDateToYYYYMMDD("")).toBeNull();
  });
});

describe("getDateRange", () => {
  it("returns UTC start and end spanning 24 hours", () => {
    const { startOfDay, endOfDay } = getDateRange("2026-01-10");
    expect(startOfDay.toISOString()).toBe("2026-01-10T00:00:00.000Z");
    expect(endOfDay.getTime() - startOfDay.getTime()).toBe(24 * 60 * 60 * 1000);
  });
});
