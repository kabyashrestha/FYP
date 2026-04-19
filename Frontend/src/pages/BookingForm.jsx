import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaUser, FaEnvelope, FaPhone, FaUsers, FaCalendarAlt, FaClock, FaIdCard, FaCreditCard, FaCheckCircle } from "react-icons/fa";
import axios from "axios";

const API_BASE = "/api";
const ROOM_TYPE_LABELS = {
  single: "Single",
  double: "Double",
  twin: "Twin",
  triple: "Triple",
  deluxe: "Deluxe",
  executive: "Executive",
  suite: "Suites",
};

const BookingForm = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const bookingDetails = location.state;

  const loggedInUser = (() => {
    try {
      const raw = sessionStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  })();

  const [formData, setFormData] = useState({
    name: loggedInUser?.name ?? "",
    email: loggedInUser?.email ?? "",
    phone: "",
    travelers: bookingDetails?.travelers || 1,
    date: bookingDetails?.date ? new Date(bookingDetails.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
    time: bookingDetails?.checkInTime || bookingDetails?.time || "9:00 AM",
    checkInTime: bookingDetails?.checkInTime || bookingDetails?.time || "9:00 AM",
    checkOutTime: bookingDetails?.isBanquetVenue ? "" : bookingDetails?.checkOutTime || "11:00 AM",
    idImage: null,
    venueName: bookingDetails?.venueName || "",
    venueId: bookingDetails?.venueId || "",
  });

  const [paymentMethod, setPaymentMethod] = useState("bookNow");
  const [pricePerTraveler] = useState(bookingDetails?.price || 0);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  const isBanquetVenue = Boolean(bookingDetails?.isBanquetVenue);
  const banquetGuestCount = Math.max(1, Number(bookingDetails?.guestCount) || 1);
  const totalPrice = bookingDetails?.total != null ? Number(bookingDetails.total) : (formData.travelers * pricePerTraveler);
  const selectedMenu = bookingDetails?.selectedMenu || null;
  const menuPrice = bookingDetails?.menuPrice != null ? Number(bookingDetails.menuPrice) : null;
  const totalFoodCost = bookingDetails?.totalFoodCost != null ? Number(bookingDetails.totalFoodCost) : 0;
  const selectedRoomType = isBanquetVenue ? "" : bookingDetails?.selectedRoomType || "";
  const partyTypeRequired = Boolean(bookingDetails?.partyTypeRequired);
  const partyType = typeof bookingDetails?.partyType === "string" ? bookingDetails.partyType.trim() : "";

  useEffect(() => {
    if (!formData.venueId || !formData.date) {
      setAvailability(null);
      return;
    }
    let cancelled = false;
    setAvailabilityLoading(true);
    const dateStr = formData.date.includes("T") ? formData.date.split("T")[0] : formData.date;
    fetch(`${API_BASE}/venues/${formData.venueId}/availability?date=${encodeURIComponent(dateStr)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setAvailability(data);
      })
      .catch(() => {
        try {
          fetch(`http://127.0.0.1:3001/api/venues/${formData.venueId}/availability?date=${encodeURIComponent(dateStr)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => { if (!cancelled && data) setAvailability(data); });
        } catch (_) {}
      })
      .finally(() => {
        if (!cancelled) setAvailabilityLoading(false);
      });
    return () => { cancelled = true; };
  }, [formData.venueId, formData.date]);

  const lastAlertDate = useRef(null);
  useEffect(() => {
    if (!availabilityLoading && availability && availability.remaining === 0 && formData.date) {
      const dateKey = formData.date.slice(0, 10);
      if (lastAlertDate.current !== dateKey) {
        lastAlertDate.current = dateKey;
        alert("The hotel is fully booked for this date. Please choose another date.");
      }
    } else if (availability?.remaining > 0) lastAlertDate.current = null;
  }, [availabilityLoading, availability?.remaining, availability?.date, formData.date]);

  const handleInputChange = (e) => {
    const { name, value, files } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: files ? files[0] : value
    }));
    // Clear error when user starts typing
    if (errors[name] || (name === "date" && errors.availability)) {
      setErrors((prev) => {
        const next = { ...prev, [name]: "" };
        if (name === "date") delete next.availability;
        return next;
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }
    if (!formData.phone.trim()) {
      newErrors.phone = "Phone is required";
    } else if (!/^\d{10,15}$/.test(formData.phone)) {
      newErrors.phone = "Invalid phone number";
    }
    if (!isBanquetVenue) {
      if (formData.travelers < 1) {
        newErrors.travelers = "At least 1 traveler required";
      }
      if (availability && availability.remaining !== null && formData.travelers > availability.remaining) {
        newErrors.travelers = availability.remaining === 0
          ? "The hotel is fully booked for this date. Please choose another date."
          : `Only ${availability.remaining} spot${availability.remaining === 1 ? "" : "s"} left for this date.`;
      }
    } else if (availability && availability.remaining !== null && banquetGuestCount > availability.remaining) {
      newErrors.availability = availability.remaining === 0
        ? "The hotel is fully booked for this date. Please choose another date."
        : `Not enough capacity for this date (${availability.remaining} spot${availability.remaining === 1 ? "" : "s"} left).`;
    }
    if (!formData.venueId) {
      newErrors.venueId = "Please start from the venue page and click Book Now.";
    }
    if (partyTypeRequired && !partyType) {
      newErrors.partyType = "Party type is required. Go back to the venue page and select one under food packages.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    const token = sessionStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const payload = {
      venueId: formData.venueId,
      contactName: formData.name.trim(),
      contactEmail: formData.email.trim(),
      contactPhone: formData.phone.trim(),
      eventDate: formData.date,
      eventTime: formData.checkInTime || formData.time,
      checkInTime: formData.checkInTime || formData.time,
      checkOutTime: isBanquetVenue ? "" : formData.checkOutTime || "11:00 AM",
      selectedRoomType: selectedRoomType || undefined,
      roomPrice: Number(pricePerTraveler) || 0,
      guestCount: isBanquetVenue ? banquetGuestCount : formData.travelers,
      totalAmount: totalPrice,
      specialRequests: paymentMethod === "payNow" ? "Payment: Pay Now (screenshot provided)" : "Payment: Book Now",
    };
    if (selectedMenu) {
      payload.selectedMenu = selectedMenu;
      if (menuPrice != null) payload.menuPrice = menuPrice;
      payload.totalFoodCost = totalFoodCost;
    }
    if (partyTypeRequired || partyType) {
      payload.partyType = partyType;
    }

    try {
      if (paymentMethod === "payNow") {
        const amountInPaisa = Math.round(Number(totalPrice) * 100);
        const createOrderId = () => `BOOK-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
        let orderId = createOrderId();
        const orderName = formData.venueName || "Venue Booking";
        const returnUrl = `${window.location.origin}/payment/khalti/callback`;

        const initiateKhalti = async (apiUrl, customOrderId) => axios.post(apiUrl, {
          amount: amountInPaisa,
          purchaseOrderId: customOrderId,
          purchaseOrderName: orderName,
          returnUrl,
          websiteUrl: window.location.origin,
          customerInfo: {
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
          },
        }, { headers });

        let initResponse;
        try {
          initResponse = await initiateKhalti("/api/payments/khalti/initiate", orderId);
        } catch (firstErr) {
          if (firstErr.response?.status === 404 || firstErr.code === "ERR_NETWORK") {
            initResponse = await initiateKhalti("http://127.0.0.1:3001/api/payments/khalti/initiate", orderId);
          } else if (
            String(firstErr?.response?.data?.message || "").toLowerCase().includes("similar request")
          ) {
            orderId = createOrderId();
            initResponse = await initiateKhalti("/api/payments/khalti/initiate", orderId);
          } else {
            throw firstErr;
          }
        }

        if (!initResponse?.data?.payment_url || !initResponse?.data?.pidx) {
          throw new Error("Khalti payment URL not returned.");
        }

        const bookingPayloadForCallback = {
          ...payload,
          specialRequests: `Payment: Khalti (Pending) | Order: ${orderId}`,
        };
        sessionStorage.setItem(
          "khaltiPendingBooking",
          JSON.stringify({
            pidx: initResponse.data.pidx,
            bookingPayload: bookingPayloadForCallback,
          })
        );

        window.location.href = initResponse.data.payment_url;
        return;
      }

      let apiUrl = "/api/bookings";
      let response;
      try {
        response = await axios.post(apiUrl, payload, { headers });
      } catch (firstErr) {
        if (firstErr.response?.status === 404 || firstErr.code === "ERR_NETWORK") {
          apiUrl = "http://127.0.0.1:3001/api/bookings";
          response = await axios.post(apiUrl, payload, { headers });
        } else {
          throw firstErr;
        }
      }

      if (response.data.success) {
        alert("Booking submitted successfully! Please make payment before your visit.");
        navigate("/venue");
      } else {
        alert(`Booking failed: ${response.data.message || "Unknown error"}`);
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApiError = (error) => {
    console.error("Booking error:", error);
    if (error.response) {
      const { data, status } = error.response;
      const message =
        (data && typeof data === "object" && data.message) ||
        (typeof data === "string" && data) ||
        error.response.statusText ||
        `Request failed (${status})`;

      if (data && typeof data === "object" && data.errorType === "VALIDATION_ERROR") {
        const newErrors = {};
        if (message.includes("email")) newErrors.email = "Invalid email";
        if (message.includes("phone")) newErrors.phone = "Invalid phone";
        if (message.includes("travelers")) newErrors.travelers = "Invalid travelers count";
        setErrors(newErrors);
      }
      alert(`Booking failed: ${message}`);
    } else if (error.request) {
      alert("Network error - please check your connection and that the backend is running on port 3001.");
    } else {
      alert(`Booking failed: ${error.message || "An unexpected error occurred"}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 py-12 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-block px-4 py-2 bg-gradient-to-r from-[#10B981] to-[#14B8A6] rounded-full text-white text-sm font-semibold mb-4">
            Complete Your Booking
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">
            Booking Form for{" "}
            <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">
              {formData.venueName || "Venue"}
            </span>
          </h1>
          <p className="text-gray-600">Fill in your details to complete the reservation</p>
        </div>

        {/* Booking Summary Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 mb-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <FaCheckCircle className="text-[#10B981]" />
            Booking Summary
          </h3>
          <div className="grid md:grid-cols-2 gap-4 text-gray-700">
            <div>
              <p className="text-sm text-gray-500 mb-1">Venue</p>
              <p className="font-semibold">{formData.venueName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">Date & Time</p>
              <p className="font-semibold">
                {new Date(formData.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                {isBanquetVenue ? (
                  <> · Event start {formData.checkInTime || formData.time}</>
                ) : formData.checkInTime || formData.checkOutTime ? (
                  <> · Check-in {formData.checkInTime || formData.time} · Check-out {formData.checkOutTime || "—"}</>
                ) : (
                  <> at {formData.time}</>
                )}
              </p>
            </div>
            {!isBanquetVenue && (
              <div>
                <p className="text-sm text-gray-500 mb-1">Travelers</p>
                <p className="font-semibold">{formData.travelers} {formData.travelers === 1 ? 'Person' : 'People'}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-500 mb-1">{isBanquetVenue ? "Price per day" : "Price per Person"}</p>
              <p className="font-semibold">NPR {pricePerTraveler.toLocaleString()}</p>
            </div>
            {selectedRoomType && (
              <div>
                <p className="text-sm text-gray-500 mb-1">Room Type</p>
                <p className="font-semibold">{ROOM_TYPE_LABELS[selectedRoomType] || selectedRoomType}</p>
              </div>
            )}
            {partyType && (
              <div>
                <p className="text-sm text-gray-500 mb-1">Party type</p>
                <p className="font-semibold">{partyType}</p>
              </div>
            )}
            {selectedMenu && (
              <>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Selected Menu</p>
                  <p className="font-semibold">{selectedMenu}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Food Cost</p>
                  <p className="font-semibold">NPR {totalFoodCost.toLocaleString()}</p>
                </div>
              </>
            )}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
            {isBanquetVenue && (
              <>
                <div className="flex justify-between text-gray-600">
                  <span>Venue (per day)</span>
                  <span>NPR {Number(pricePerTraveler || 0).toLocaleString()}</span>
                </div>
                {selectedMenu && (
                  <div className="flex justify-between text-gray-600">
                    <span>Food</span>
                    <span>NPR {totalFoodCost.toLocaleString()}</span>
                  </div>
                )}
              </>
            )}
            {!isBanquetVenue && selectedMenu && (
              <div className="flex justify-between text-gray-600">
                <span>Venue</span>
                <span>NPR {(formData.travelers * pricePerTraveler).toLocaleString()}</span>
              </div>
            )}
            {!isBanquetVenue && selectedMenu && (
              <div className="flex justify-between text-gray-600">
                <span>Food</span>
                <span>NPR {totalFoodCost.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
              <span className="text-lg font-semibold text-gray-900">Total Amount</span>
              <span className="text-3xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">
                NPR {totalPrice.toLocaleString()}
              </span>
            </div>
            {errors.partyType && (
              <p className="text-red-600 text-sm mt-3">{errors.partyType}</p>
            )}
          </div>
        </div>

        {/* Main Form */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information Section */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <FaUser className="text-[#1E40AF]" />
                Personal Information
              </h2>
              <div className="space-y-5">
                {/* Name Field */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <FaUser className="text-[#1E40AF]" size={14} />
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-lg focus:outline-none transition-colors ${
                      errors.name ? "border-red-300 focus:border-red-500" : "border-gray-200 focus:border-[#1E40AF]"
                    }`}
                    placeholder="Enter your full name"
                  />
                  {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                </div>

                {/* Email Field */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <FaEnvelope className="text-[#1E40AF]" size={14} />
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-lg focus:outline-none transition-colors ${
                      errors.email ? "border-red-300 focus:border-red-500" : "border-gray-200 focus:border-[#1E40AF]"
                    }`}
                    placeholder="your.email@example.com"
                  />
                  {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                </div>

                {/* Phone Field */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <FaPhone className="text-[#1E40AF]" size={14} />
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-lg focus:outline-none transition-colors ${
                      errors.phone ? "border-red-300 focus:border-red-500" : "border-gray-200 focus:border-[#1E40AF]"
                    }`}
                    placeholder="98XXXXXXXX"
                  />
                  {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
                </div>
              </div>
            </div>

            {/* Booking Details Section */}
            <div className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <FaCalendarAlt className="text-[#1E40AF]" />
                Booking Details
              </h2>
              <div className="grid md:grid-cols-2 gap-5">
                {/* Date Field */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <FaCalendarAlt className="text-[#1E40AF]" size={14} />
                    Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                    min={new Date().toISOString().split("T")[0]}
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  />
                </div>

                {/* Check-in (banquet: event start only; hotels: check-in + check-out) */}
                <div className={`grid gap-4 ${isBanquetVenue ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <FaClock className="text-[#1E40AF]" size={14} />
                      {isBanquetVenue ? "Event start time" : "Check-in time"}
                    </label>
                    <input
                      type="text"
                      name="checkInTime"
                      value={formData.checkInTime || formData.time}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                      placeholder="9:00 AM"
                    />
                  </div>
                  {!isBanquetVenue && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <FaClock className="text-[#10B981]" size={14} />
                        Check-out time
                      </label>
                      <input
                        type="text"
                        name="checkOutTime"
                        value={formData.checkOutTime}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                        placeholder="11:00 AM"
                      />
                    </div>
                  )}
                </div>

                {!isBanquetVenue && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <FaUsers className="text-[#1E40AF]" size={14} />
                      Number of Travelers
                    </label>
                    <input
                      type="number"
                      name="travelers"
                      value={formData.travelers}
                      onChange={handleInputChange}
                      required
                      min={1}
                      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-lg focus:outline-none transition-colors ${
                        errors.travelers ? "border-red-300 focus:border-red-500" : "border-gray-200 focus:border-[#1E40AF]"
                      }`}
                    />
                    {errors.travelers && <p className="text-red-500 text-sm mt-1">{errors.travelers}</p>}
                  </div>
                )}

                {/* Real-time availability */}
                {formData.venueId && formData.date && (
                  <div className="md:col-span-2">
                    {availabilityLoading ? (
                      <p className="text-sm text-gray-500">Checking availability…</p>
                    ) : availability ? (
                      availability.remaining === 0 ? (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                          The hotel is fully booked for this date. Please choose another date.
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
                          {availability.remaining} spot{availability.remaining === 1 ? "" : "s"} left for this date (venue capacity: {availability.capacity}).
                        </div>
                      )
                    ) : null}
                    {errors.availability && (
                      <p className="text-red-500 text-sm mt-2">{errors.availability}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ID Upload Section */}
            <div className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <FaIdCard className="text-[#1E40AF]" />
                Identity Verification
              </h2>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Upload ID Image
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-[#1E40AF] transition-colors">
                  <input
                    type="file"
                    name="idImage"
                    accept="image/*"
                    onChange={handleInputChange}
                    required
                    className="hidden"
                    id="idImage"
                  />
                  <label
                    htmlFor="idImage"
                    className="cursor-pointer flex flex-col items-center gap-2"
                  >
                    <FaIdCard className="text-4xl text-gray-400" />
                    <span className="text-gray-600">
                      {formData.idImage ? formData.idImage.name : "Click to upload or drag and drop"}
                    </span>
                    <span className="text-sm text-gray-500">PNG, JPG, GIF up to 10MB</span>
                  </label>
                </div>
                {errors.idImage && <p className="text-red-500 text-sm mt-1">{errors.idImage}</p>}
              </div>
            </div>

            {/* Payment Method Section */}
            <div className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <FaCreditCard className="text-[#1E40AF]" />
                Payment Method
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("bookNow")}
                  className={`p-6 rounded-xl border-2 transition-all text-left ${
                    paymentMethod === "bookNow"
                      ? "border-[#1E40AF] bg-gradient-to-br from-blue-50 to-emerald-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      paymentMethod === "bookNow" ? "border-[#1E40AF] bg-[#1E40AF]" : "border-gray-300"
                    }`}>
                      {paymentMethod === "bookNow" && <div className="w-2 h-2 rounded-full bg-white"></div>}
                    </div>
                    <span className="font-semibold text-gray-900">Book Now (Pay Later)</span>
                  </div>
                  <p className="text-sm text-gray-600">Pay when you arrive at the venue</p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("payNow")}
                  className={`p-6 rounded-xl border-2 transition-all text-left ${
                    paymentMethod === "payNow"
                      ? "border-[#10B981] bg-gradient-to-br from-emerald-50 to-teal-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      paymentMethod === "payNow" ? "border-[#10B981] bg-[#10B981]" : "border-gray-300"
                    }`}>
                      {paymentMethod === "payNow" && <div className="w-2 h-2 rounded-full bg-white"></div>}
                    </div>
                    <span className="font-semibold text-gray-900">Pay Now</span>
                  </div>
                  <p className="text-sm text-gray-600">Pay online and get instant confirmation</p>
                </button>
              </div>
            </div>

            {/* Payment Instructions (if Pay Now selected) */}
            {paymentMethod === "payNow" && (
              <div className="border-t border-gray-200 pt-6">
                <div className="bg-gradient-to-br from-yellow-50 to-amber-50 border-2 border-yellow-200 rounded-xl p-6">
                  <h3 className="font-bold text-yellow-900 mb-4 flex items-center gap-2">
                    <FaCreditCard className="text-yellow-700" />
                    Khalti Payment
                  </h3>
                  <p className="text-sm text-yellow-800">
                    You will be redirected to Khalti's secure payment page. After successful payment,
                    you will return here and your booking will be automatically confirmed.
                  </p>
                  <div className="mt-4 flex justify-between pt-2 border-t border-yellow-200">
                    <span className="font-bold text-lg">Amount:</span>
                    <span className="font-bold text-lg text-[#1E40AF]">NPR {totalPrice.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="border-t border-gray-200 pt-6">
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  (availability &&
                    availability.remaining !== null &&
                    (isBanquetVenue ? banquetGuestCount > availability.remaining : formData.travelers > availability.remaining))
                }
                className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white py-4 rounded-lg font-semibold text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Processing...
                  </span>
                ) : (
                  paymentMethod === "payNow" ? "Pay Now & Complete Booking" : "Book Now"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookingForm;
