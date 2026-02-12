import React, { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { FaRegClock, FaUsers, FaMapMarkerAlt, FaStar, FaWifi, FaParking, FaUtensils } from "react-icons/fa";

const API_BASE = "/api/venues";
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop";

const VenueDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const searchState = location.state;

  const [date, setDate] = useState(() => {
    if (searchState?.date) {
      const d = new Date(searchState.date);
      return isNaN(d.getTime()) ? new Date() : d;
    }
    return new Date();
  });
  const [travelers, setTravelers] = useState(Number(searchState?.travelers) || 2);
  const [selectedTime, setSelectedTime] = useState("9:00 AM");
  const [venue, setVenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const timeSlots = ["7:30 AM", "8:00 AM", "8:30 AM", "9:00 AM", "10:00 AM", "11:00 AM"];
  
  const dateStr = date.toISOString().split("T")[0];
  useEffect(() => {
    if (!venue?._id) return;
    let cancelled = false;
    setAvailabilityLoading(true);
    fetch(`${API_BASE}/${venue._id}/availability?date=${encodeURIComponent(dateStr)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled && data) setAvailability(data); })
      .catch(() => setAvailability(null))
      .finally(() => { if (!cancelled) setAvailabilityLoading(false); });
    return () => { cancelled = true; };
  }, [venue?._id, dateStr]);

  // Load venue from database
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`${API_BASE}/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message || "Failed to load venue");
        if (!cancelled) {
          setVenue(data);
          setCurrentImageIndex(0);
        }
      } catch (e) {
        console.error("Error loading venue:", e);
        if (!cancelled) setError(e?.message || "Failed to load venue");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (id) load();
    return () => { cancelled = true; };
  }, [id]);
  
  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#1E40AF] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading venue details...</p>
        </div>
      </div>
    );
  }
  
  // Ensure venue exists
  if (!venue) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Venue Not Found</h1>
          <p className="text-gray-600 mb-6">{error || "The venue you're looking for doesn't exist."}</p>
          <button
            onClick={() => navigate('/venue')}
            className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white px-6 py-3 rounded-lg font-semibold hover:from-[#1E3A8A] hover:to-[#059669] transition-all"
          >
            Back to Venues
          </button>
        </div>
      </div>
    );
  }

  const handleBookNow = () => {
    const price = Number(venue.pricePerDay || 0);
    const total = travelers * price;
    navigate("/booking", {
      state: {
        venueId: venue._id,
        date,
        travelers,
        time: selectedTime,
        venueName: venue.name,
        price,
        total,
      },
    });
  };

  const nextImage = () => {
    if (venue.images && venue.images.length > 0) {
      setCurrentImageIndex((prev) => (prev + 1) % venue.images.length);
    }
  };

  const prevImage = () => {
    if (venue.images && venue.images.length > 0) {
      setCurrentImageIndex((prev) => (prev - 1 + venue.images.length) % venue.images.length);
    }
  };

  const venueImages = (() => {
    const raw = venue.images;
    if (Array.isArray(raw)) {
      const list = raw.map((u) => (u && String(u).trim()) || null).filter(Boolean);
      if (list.length > 0) return list;
    }
    if (typeof raw === "string" && raw.trim()) return [raw.trim()];
    return [FALLBACK_IMAGE];
  })();
  const venueAmenities = Array.isArray(venue.amenities) && venue.amenities.length > 0 ? venue.amenities : [];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section with Image */}
      <div className="relative">
        <div className="h-[500px] md:h-[600px] w-full relative overflow-hidden">
          {venueImages.length > 0 ? (
            <>
              <img
                src={venueImages[currentImageIndex]}
                alt={venue.name}
                className="w-full h-[500px] md:h-[600px] object-cover"
                onError={(e) => {
                  e.target.src = FALLBACK_IMAGE;
                }}
              />
              {venueImages.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg transition-all"
                  >
                    ←
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg transition-all"
                  >
                    →
                  </button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                    {venueImages.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-2 h-2 rounded-full transition-all ${
                          index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
            </>
          ) : (
            <div className="w-full h-[500px] md:h-[600px] bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
              <p className="text-gray-500">No images available</p>
            </div>
          )}
        </div>
        
        {/* Venue Title Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-3">{venue.name}</h1>
            <div className="flex items-center gap-4 text-white">
              <div className="flex items-center gap-2">
                <FaMapMarkerAlt className="text-[#10B981]" />
                <span>{venue.city}{venue.address ? `, ${venue.address}` : ""}</span>
              </div>
              <div className="flex items-center gap-2">
                <FaStar className="text-yellow-400" />
                <span>4.8</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Left Column - Venue Details */}
          <div className="md:col-span-2 space-y-8">
            {/* Description */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                About <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">{venue.name}</span>
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed">
                {venue.description}
              </p>
            </div>

            {/* Amenities */}
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Amenities</h3>
              {venueAmenities.length === 0 ? (
                <p className="text-gray-600">No amenities listed.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {venueAmenities.map((amenity, index) => (
                    <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
                      {amenity.includes("WiFi") && <FaWifi className="text-[#1E40AF]" />}
                      {amenity.includes("Parking") && <FaParking className="text-[#1E40AF]" />}
                      {amenity.includes("Restaurant") && <FaUtensils className="text-[#1E40AF]" />}
                      <span className="text-gray-700 font-medium">{amenity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* What's Included */}
            <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-2xl border border-gray-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">What's Included</h3>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>Free cancellation up to 24 hours before</span>
                </li>
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>Reserve now & pay later</span>
                </li>
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>Lowest price guarantee</span>
                </li>
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>24/7 customer support</span>
                </li>
              </ul>
            </div>

            {/* Location Map - below What's Included; uses venue map link when set */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                <FaMapMarkerAlt className="text-[#10B981]" />
                Location
              </h3>
              <p className="text-gray-600 mb-4">
                {[venue.address, venue.city].filter(Boolean).join(", ") || "Address not specified"}
              </p>
              {(() => {
                const rawLink = (venue.mapLink && typeof venue.mapLink === "string") ? venue.mapLink.trim() : "";
                const fallbackQuery = [venue.address, venue.city].filter(Boolean).join(", ") || venue.name;
                const fallbackSrc = `https://www.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`;

                function toEmbedUrl(url) {
                  if (!url) return null;
                  const u = url.trim();
                  if (u.includes("/embed") || u.includes("output=embed")) return u;
                  if (u.includes("goo.gl/maps") || u.includes("maps.app.goo.gl")) return null;
                  if (u.startsWith("https://www.google.com/maps") || u.startsWith("https://google.com/maps")) {
                    const atMatch = u.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*),(\d+)z/);
                    if (atMatch) {
                      const [, lat, lng, zoom] = atMatch;
                      return `https://www.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;
                    }
                    const sep = u.includes("?") ? "&" : "?";
                    return u + sep + "output=embed";
                  }
                  return `https://www.google.com/maps?q=${encodeURIComponent(u)}&output=embed`;
                }

                const iframeSrc = toEmbedUrl(rawLink) || fallbackSrc;
                return (
                  <>
                    {rawLink && (
                      <a
                        href={rawLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[#1E40AF] hover:text-[#10B981] font-medium mb-3"
                      >
                        View on Google Maps
                      </a>
                    )}
                    <div className="w-full h-80 rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                      <iframe
                        title="Venue location"
                        src={iframeSrc}
                        className="w-full h-full border-0"
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  </>
                );
              })()}
            </div>

            {/* More images - below map */}
            {venueImages.length > 0 && (
              <div className="bg-white p-6 rounded-2xl border border-gray-100">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">More images</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {venueImages.map((url, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setCurrentImageIndex(index)}
                      className={`aspect-video rounded-xl overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-[#1E40AF] ${
                        currentImageIndex === index ? "border-[#1E40AF] ring-2 ring-[#1E40AF]/30" : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${venue.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = FALLBACK_IMAGE;
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Booking Card */}
          <div className="md:col-span-1">
            <div className="sticky top-6 bg-white rounded-xl border-2 border-gray-100 shadow-2xl p-6 space-y-6">
              <div>
                <div className="text-3xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent mb-2">
                  NPR {Number(venue.pricePerDay || 0).toLocaleString()}
                </div>
                <p className="text-gray-600">per day</p>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Select Date</label>
                <input
                  type="date"
                  value={date.toISOString().split('T')[0]}
                  onChange={(e) => {
                    const newDate = new Date(e.target.value);
                    if (!isNaN(newDate.getTime())) {
                      setDate(newDate);
                    }
                  }}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <FaUsers className="text-[#1E40AF]" /> Number of Travelers
                </label>
                <input
                  type="number"
                  min="1"
                  value={travelers}
                  onChange={(e) => setTravelers(Math.max(1, Number(e.target.value)))}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                />
              </div>

              {availabilityLoading && <p className="text-sm text-gray-500">Checking availability…</p>}
              {!availabilityLoading && availability && (
                availability.remaining === 0 ? (
                  <p className="text-sm font-medium text-rose-600 bg-rose-50 p-3 rounded-lg">The hotel is fully booked for this date.</p>
                ) : (
                  <p className="text-sm font-medium text-emerald-700 bg-emerald-50 p-3 rounded-lg">
                    {availability.remaining} spot{availability.remaining === 1 ? "" : "s"} left (capacity {availability.capacity})
                  </p>
                )
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <FaRegClock className="text-[#1E40AF]" /> Select Time
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {timeSlots.map((time) => (
                    <button
                      key={time}
                      onClick={() => setSelectedTime(time)}
                      className={`w-full px-4 py-2 rounded-lg font-medium transition-all ${
                        time === selectedTime
                          ? "bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white border-0"
                          : "bg-white border-2 border-gray-200 hover:border-[#1E40AF] text-gray-700"
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-gray-600">Total Price</span>
                  <span className="text-2xl font-bold text-gray-900">
                    NPR {(travelers * Number(venue.pricePerDay || 0)).toLocaleString()}
                  </span>
                </div>
                <button 
                  onClick={() => {
                    if (availability && availability.remaining !== null && (availability.remaining === 0 || travelers > availability.remaining)) {
                      alert("The hotel is fully booked for this date. Please choose another date.");
                      return;
                    }
                    handleBookNow();
                  }}
                  disabled={availability && availability.remaining !== null && (availability.remaining === 0 || travelers > availability.remaining)}
                  className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white hover:from-[#1E3A8A] hover:to-[#059669] shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all py-6 text-lg font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  Book Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VenueDetails;
