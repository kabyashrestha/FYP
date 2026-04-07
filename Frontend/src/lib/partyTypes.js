/** Labels offered when vendors configure a venue; values are stored on the venue and in bookings. */
export const PARTY_TYPE_OPTIONS = [
  { value: "Wedding", label: "Wedding" },
  { value: "Birthday", label: "Birthday" },
  { value: "Corporate", label: "Corporate / conference" },
  { value: "Anniversary", label: "Anniversary" },
  { value: "Engagement", label: "Engagement" },
  { value: "Baby Shower", label: "Baby shower" },
  { value: "Graduation", label: "Graduation" },
  { value: "Cultural / Traditional", label: "Cultural / traditional" },
  { value: "Other", label: "Other celebration" },
];

export function partyTypesForVenue(stored) {
  let list = [];
  if (Array.isArray(stored)) {
    list = stored.map((s) => String(s).trim()).filter(Boolean);
  } else if (stored != null && typeof stored === "object") {
    // Rare: legacy or odd serialization — collect string values
    list = Object.values(stored)
      .map((s) => String(s).trim())
      .filter(Boolean);
  } else if (typeof stored === "string" && stored.trim()) {
    list = stored.split(",").map((s) => s.trim()).filter(Boolean);
  }
  if (list.length === 0) return [];
  const set = new Set(list);
  return PARTY_TYPE_OPTIONS.filter((o) => set.has(o.value));
}
