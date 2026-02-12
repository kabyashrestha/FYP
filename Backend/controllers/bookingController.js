const Booking = require("../models/Booking");
const Venue = require("../models/Venue");

// Serialize booking creation per venue+date so two concurrent requests cannot overbook
const bookingLocks = new Map();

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

// POST /api/bookings - create a booking (public; guest or logged-in user)
const createBooking = async (req, res) => {
  try {
    const {
      venueId,
      contactName,
      contactEmail,
      contactPhone,
      eventDate,
      eventTime,
      guestCount,
      totalAmount,
      specialRequests,
    } = req.body;

    if (!venueId || !contactName?.trim() || !contactPhone?.trim() || !eventDate || totalAmount == null) {
      return res.status(400).json({
        message: "Venue, contact name, contact phone, event date, and total amount are required.",
      });
    }

    const venue = await Venue.findById(venueId);
    if (!venue) {
      return res.status(404).json({ message: "Venue not found" });
    }

    const guests = guestCount ? Number(guestCount) : 1;
    const capacity = Number(venue.capacity) || 0;
    const dateStr = normalizeDateToYYYYMMDD(eventDate);
    if (!dateStr) {
      return res.status(400).json({ message: "Invalid event date." });
    }
    const { startOfDay, endOfDay } = getDateRange(dateStr);

    const lockKey = `${venueId}:${dateStr}`;
    let lock = bookingLocks.get(lockKey) || Promise.resolve();
    const thisLock = lock
      .then(() => runCreateBooking())
      .finally(() => {
        if (bookingLocks.get(lockKey) === thisLock) bookingLocks.delete(lockKey);
      });
    bookingLocks.set(lockKey, thisLock);

    async function runCreateBooking() {
      const existing = await Booking.aggregate([
        {
          $match: {
            venue: venue._id,
            eventDate: { $gte: startOfDay, $lt: endOfDay },
            status: { $in: ["pending", "confirmed", "completed"] },
          },
        },
        { $group: { _id: null, totalBooked: { $sum: { $ifNull: ["$guestCount", 0] } } } },
      ]);
      const totalBooked = existing[0] ? existing[0].totalBooked : 0;
      const remaining = Math.max(0, capacity - totalBooked);
      if (guests > remaining) {
        const err = new Error(
          remaining === 0
            ? "The hotel is fully booked for this date."
            : `Not enough capacity. Only ${remaining} spot${remaining === 1 ? "" : "s"} left for this date.`
        );
        err.statusCode = 400;
        throw err;
      }

      const userId = req.user?.id || null;
      const booking = await Booking.create({
        venue: venueId,
        user: userId,
        eventDate: startOfDay,
        eventType: specialRequests ? "event" : undefined,
        guestCount: guests,
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail?.trim() || "",
        totalAmount: Number(totalAmount),
        specialRequests: specialRequests
          ? `${specialRequests}${eventTime ? ` | Time: ${eventTime}` : ""}`
          : eventTime
            ? `Time: ${eventTime}`
            : undefined,
        status: "pending",
      });

      const populated = await Booking.findById(booking._id)
        .populate("venue", "name")
        .populate("user", "name email");

      return { populated };
    }

    const result = await thisLock;
    res.status(201).json({
      success: true,
      message: "Booking submitted successfully.",
      booking: result.populated,
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Create booking error:", error);
    const message =
      error.message || (error.errors && Object.values(error.errors).map((e) => e.message).join(", ")) || "Error creating booking";
    res.status(500).json({ message });
  }
};

module.exports = { createBooking };
