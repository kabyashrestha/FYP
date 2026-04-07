const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Venue = require("../models/Venue");
const { sendEmail } = require("../utils/sendEmail");
const { normalizeDateToYYYYMMDD, getDateRange } = require("../utils/bookingDateUtils");

// Serialize booking creation per venue+date so two concurrent requests cannot overbook
const bookingLocks = new Map();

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
      checkInTime,
      checkOutTime,
      selectedRoomType,
      roomPrice,
      guestCount,
      totalAmount,
      specialRequests,
      selectedMenu,
      menuPrice,
      totalFoodCost,
      partyType: partyTypeRaw,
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

    const offeredPartyTypes = Array.isArray(venue.partyTypes) ? venue.partyTypes.map((s) => String(s).trim()).filter(Boolean) : [];
    const partyTypeTrimmed = partyTypeRaw != null && String(partyTypeRaw).trim() ? String(partyTypeRaw).trim() : "";
    let partyType = "";
    if (offeredPartyTypes.length > 0) {
      if (!partyTypeTrimmed || !offeredPartyTypes.includes(partyTypeTrimmed)) {
        return res.status(400).json({
          message: "Please select a valid party type for this venue.",
        });
      }
      partyType = partyTypeTrimmed;
    } else if (partyTypeTrimmed) {
      partyType = partyTypeTrimmed.slice(0, 80);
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

      const userId = req.user?.id ?? req.user?._id ?? null;
      const totalAmountNum = Number(totalAmount) || 0;
      const totalFoodCostNum = Number(totalFoodCost) || 0;
      const checkInStr =
        (checkInTime && String(checkInTime).trim()) || (eventTime && String(eventTime).trim()) || "";
      const checkOutStr = checkOutTime && String(checkOutTime).trim() ? String(checkOutTime).trim() : "";
      const timeSegments = [];
      if (checkInStr) timeSegments.push(`Check-in: ${checkInStr}`);
      if (checkOutStr) timeSegments.push(`Check-out: ${checkOutStr}`);
      const timePart =
        timeSegments.length > 0
          ? timeSegments.join(" | ")
          : eventTime && String(eventTime).trim()
            ? `Time: ${String(eventTime).trim()}`
            : undefined;
      const specialRequestsFinal = specialRequests
        ? (timePart ? `${specialRequests} | ${timePart}` : specialRequests)
        : timePart;
      const isKhaltiPaid = /Payment:\s*Khalti\s*Completed/i.test(specialRequestsFinal || "");

      const booking = await Booking.create({
        venue: venueId,
        user: userId,
        eventDate: startOfDay,
        eventType: specialRequests ? "event" : undefined,
        partyType: partyType || undefined,
        guestCount: guests,
        checkInTime: checkInTime && String(checkInTime).trim() ? String(checkInTime).trim() : undefined,
        checkOutTime: checkOutTime && String(checkOutTime).trim() ? String(checkOutTime).trim() : undefined,
        selectedRoomType: selectedRoomType && String(selectedRoomType).trim() ? String(selectedRoomType).trim() : undefined,
        roomPrice: roomPrice != null ? Math.max(0, Number(roomPrice) || 0) : undefined,
        selectedMenu: selectedMenu && String(selectedMenu).trim() ? String(selectedMenu).trim() : undefined,
        menuPrice: selectedMenu ? Number(menuPrice) || 0 : undefined,
        totalFoodCost: selectedMenu ? totalFoodCostNum : undefined,
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail?.trim() || "",
        totalAmount: totalAmountNum,
        specialRequests: specialRequestsFinal,
        status: isKhaltiPaid ? "confirmed" : "pending",
      });

      const venueName = venue.name || "Venue";
      const bookingTimeDisplay =
        timeSegments.length > 0
          ? timeSegments.join(" | ")
          : eventTime && String(eventTime).trim()
            ? String(eventTime).trim()
            : "—";
      const bookingDateDisplay = dateStr;
      const brandName = process.env.APP_BRAND || "Lumina";

      const confirmationHtml = `
     <div style="font-family: Arial; padding:20px;">
       <h2 style="color:#4CAF50;">Booking Confirmed 🎉</h2>
       <p>Hello ${contactName.trim()},</p>
       <p>Your booking has been successfully confirmed.</p>

       <div style="background:#f5f5f5; padding:15px; border-radius:10px;">
         <p><strong>Venue:</strong> ${venueName}</p>
         <p><strong>Date:</strong> ${bookingDateDisplay}</p>
         <p><strong>Time:</strong> ${bookingTimeDisplay}</p>
       </div>

       <p style="margin-top:20px;">Thank you for using ${brandName} </p>
     </div>
   `;

      const customerEmail = contactEmail?.trim();
      if (customerEmail) {
        try {
          await sendEmail(customerEmail, "Booking Confirmed ", confirmationHtml);
          console.log("Email sent successfully");
        } catch (emailErr) {
          console.log("Email failed");
          console.error(emailErr);
        }
      }

      const adminEmail = process.env.ADMIN_EMAIL?.trim();
      if (adminEmail) {
        const adminHtml = `
     <div style="font-family: Arial; padding:20px;">
       <h2 style="color:#333;">New booking received</h2>
       <div style="background:#f5f5f5; padding:15px; border-radius:10px;">
         <p><strong>Booking ID:</strong> ${String(booking._id)}</p>
         <p><strong>Guest:</strong> ${contactName.trim()}</p>
         <p><strong>Email:</strong> ${customerEmail || "—"}</p>
         <p><strong>Phone:</strong> ${contactPhone.trim()}</p>
         <p><strong>Venue:</strong> ${venueName}</p>
         <p><strong>Date:</strong> ${bookingDateDisplay}</p>
         <p><strong>Time:</strong> ${bookingTimeDisplay}</p>
         <p><strong>Guests:</strong> ${guests}</p>
         <p><strong>Total amount:</strong> ${totalAmountNum}</p>
       </div>
     </div>
   `;
        try {
          await sendEmail(adminEmail, `New booking: ${venueName} — ${bookingDateDisplay}`, adminHtml);
          console.log("Email sent successfully");
        } catch (emailErr) {
          console.log("Email failed");
          console.error(emailErr);
        }
      }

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

// GET /api/bookings/my - get bookings for the logged-in user (auth required)
// Shows bookings where user id matches OR contactEmail matches (so guest bookings with same email appear)
const getMyBookings = async (req, res) => {
  try {
    const rawUserId = req.user?.id ?? req.user?._id;
    const userEmail = req.user?.email ? String(req.user.email).trim().toLowerCase() : "";
    if (!rawUserId && !userEmail) return res.status(401).json({ message: "Authentication required" });

    const conditions = [];
    // Use ObjectId so query matches DB (JWT often gives string id)
    if (rawUserId && mongoose.Types.ObjectId.isValid(rawUserId)) {
      conditions.push({ user: new mongoose.Types.ObjectId(String(rawUserId)) });
    }
    if (userEmail) {
      const escaped = userEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      conditions.push({ contactEmail: new RegExp(`^${escaped}$`, "i") });
    }
    const query = conditions.length > 1 ? { $or: conditions } : conditions[0] || {};
    if (conditions.length === 0) {
      return res.json([]);
    }

    const bookings = await Booking.find(query)
      .populate("venue", "name address city pricePerDay")
      .sort({ createdAt: -1 })
      .lean();

    res.json(bookings);
  } catch (error) {
    console.error("Get my bookings error:", error);
    res.status(500).json({ message: "Error fetching bookings" });
  }
};

// DELETE /api/bookings/:bookingId - cancel (delete) own booking (auth required)
// Allow delete if booking belongs to user id OR contactEmail matches (same as getMyBookings)
const deleteMyBooking = async (req, res) => {
  try {
    const userId = req.user?.id ?? req.user?._id;
    const userEmail = req.user?.email ? String(req.user.email).trim().toLowerCase() : "";
    if (!userId && !userEmail) return res.status(401).json({ message: "Authentication required" });
    const { bookingId } = req.params;

    const ownerConditions = [];
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      ownerConditions.push({ user: new mongoose.Types.ObjectId(String(userId)) });
    }
    if (userEmail) {
      const escaped = userEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      ownerConditions.push({ contactEmail: new RegExp(`^${escaped}$`, "i") });
    }
    const query = ownerConditions.length > 1
      ? { _id: bookingId, $or: ownerConditions }
      : { _id: bookingId, ...ownerConditions[0] };

    const booking = await Booking.findOne(query);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found or you do not have permission to cancel it" });
    }

    await Booking.findByIdAndDelete(bookingId);
    res.json({ success: true, message: "Reservation cancelled successfully." });
  } catch (error) {
    console.error("Delete my booking error:", error);
    res.status(500).json({ message: "Error cancelling booking" });
  }
};

module.exports = { createBooking, getMyBookings, deleteMyBooking };
