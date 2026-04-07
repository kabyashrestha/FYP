// Normalize to YYYY-MM-DD (UTC) so capacity check and storage always use the same day
function normalizeDateToYYYYMMDD(eventDate) {
  if (typeof eventDate === "string" && /^\d{4}-\d{2}-\d{2}/.test(eventDate.trim())) {
    return eventDate.trim().slice(0, 10);
  }
  const d = new Date(eventDate);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function getDateRange(dateStr) {
  const startOfDay = new Date(dateStr + "T00:00:00.000Z");
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
  return { startOfDay, endOfDay };
}

module.exports = { normalizeDateToYYYYMMDD, getDateRange };
