import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaRegClock, FaUsers, FaMapMarkerAlt, FaStar, FaWifi, FaParking, FaUtensils } from "react-icons/fa";

// Venue names from Venue.jsx - matching by name
const venueNames = [
  "The soltee Kathmandu", "Hyaat", "Marriot", "Hilton", "Hotel Timila", "Green village Resort",
  "Land Mark Banquet", "The Malla Hotel", "Annapurna Hotel", "Hotel Mystic Moutain",
  "Kantipur Temple House", "Herenya Lyaku", "Meghauli Serai", "Tiger Tops Tharu Lodge",
  "Barahi Jungle Lodge", "Hotel Yak & Yeti", "Shangri-La Kathmandu", "Hotel Shanker",
  "Aloft Kathmandu", "Vivanta Kathmandu", "Radisson Hotel Kathmandu", "Gokarna Forest Resort",
  "Dwarika's Hotel", "Hotel Himalaya", "Club Himalaya Nagarkot", "Park Village Hotel",
  "Kasara Resort", "Fishtail Lodge Pokhara", "Temple Tree Resort", "Atithi Resort & Spa",
  "Mount Kailash Resort", "Hotel Barahi", "Waterfront Resort Pokhara", "Hotel Pokhara Grande",
  "The Begnas Lake Resort", "Taj Meghauli Serai", "The Pavilions Himalayas", "Hotel Country Villa",
  "Panorama View Tower Hotel", "Hotel View Point", "Chandeshwori Hotel", "Hotel Snow Peak",
  "Hotel KGH Group", "Baber Mahal Vilas", "Hotel Moonlight", "Hotel Buddha",
  "Hotel Ganesh Himal", "Hotel Encounter Nepal", "Hotel Vajra", "Ambassador Garden Home"
];

// Venue data with additional details for specific venues
const venuesData = [
  { 
    id: 1, 
    name: "The soltee Kathmandu", 
    images: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1505409859467-3a796fd5798e?w=1200&h=800&fit=crop"
    ], 
    price: 8000,
    location: "Kathmandu, Nepal",
    rating: 4.8,
    description: "Experience luxury and elegance at The Soltee Kathmandu. Perfect for weddings, corporate events, and celebrations.",
    amenities: ["Free WiFi", "Parking", "Restaurant", "Conference Hall", "Swimming Pool"]
  },
  { 
    id: 2, 
    name: "Hyaat", 
    images: [
      "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1519167758481-83f29da8c1b8?w=1200&h=800&fit=crop"
    ], 
    price: 12000,
    location: "Kathmandu, Nepal",
    rating: 4.9,
    description: "Premium venue with world-class amenities and exceptional service.",
    amenities: ["Free WiFi", "Parking", "Restaurant", "Spa", "Gym"]
  },
  { 
    id: 3, 
    name: "Marriot", 
    images: [
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200&h=800&fit=crop"
    ], 
    price: 15000,
    location: "Kathmandu, Nepal",
    rating: 4.7,
    description: "Elegant venue perfect for all types of events and celebrations.",
    amenities: ["Free WiFi", "Parking", "Restaurant", "Bar", "Event Hall"]
  },
  { 
    id: 4, 
    name: "Hilton", 
    images: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&h=800&fit=crop"
    ], 
    price: 10000,
    location: "Kathmandu, Nepal",
    rating: 4.6,
    description: "Modern venue with state-of-the-art facilities for your events.",
    amenities: ["Free WiFi", "Parking", "Restaurant", "Business Center"]
  },
  { 
    id: 5, 
    name: "Hotel Timila", 
    images: [
      "https://images.unsplash.com/photo-1505409859467-3a796fd5798e?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1200&h=800&fit=crop"
    ], 
    price: 6000,
    location: "Kathmandu, Nepal",
    rating: 4.5,
    description: "Charming venue with traditional architecture and modern amenities.",
    amenities: ["Free WiFi", "Parking", "Restaurant"]
  },
  { 
    id: 6, 
    name: "Green village Resort", 
    images: [
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1505409859467-3a796fd5798e?w=1200&h=800&fit=crop"
    ], 
    price: 7000,
    location: "Pokhara, Nepal",
    rating: 4.4,
    description: "Scenic resort surrounded by nature, perfect for peaceful events.",
    amenities: ["Free WiFi", "Parking", "Restaurant", "Garden", "Lake View"]
  },
];

// Default venue data for venues not in the detailed list above
const getDefaultVenueData = (id, name) => {
  // Calculate price based on ID (varied pricing)
  const basePrice = 5000 + (id % 10) * 500;
  
  return {
    id,
    name: name || venueNames[id - 1] || `Venue ${id}`,
    images: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&h=800&fit=crop",
      "https://images.unsplash.com/photo-1505409859467-3a796fd5798e?w=1200&h=800&fit=crop"
    ],
    price: basePrice,
    location: id <= 25 ? "Kathmandu, Nepal" : "Pokhara, Nepal",
    rating: 4.0 + (id % 5) * 0.1,
    description: `Experience the best ambiance for your event at ${name || venueNames[id - 1] || `Venue ${id}`}. A premium venue perfect for weddings, corporate events, and special celebrations.`,
    amenities: ["Free WiFi", "Parking", "Restaurant", "Event Hall"]
  };
};

const VenueDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [date, setDate] = useState(new Date());
  const [travelers, setTravelers] = useState(2);
  const [selectedTime, setSelectedTime] = useState("9:00 AM");
  const [venue, setVenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const timeSlots = ["7:30 AM", "8:00 AM", "8:30 AM", "9:00 AM", "10:00 AM", "11:00 AM"];
  
  // Parse the ID and find venue
  useEffect(() => {
    try {
      const venueId = parseInt(id);
      
      if (isNaN(venueId)) {
        setVenue(null);
        setLoading(false);
        return;
      }
      
      // Find venue by ID in detailed data, or create default if not found
      let foundVenue = venuesData.find((v) => v.id === venueId);
      if (!foundVenue) {
        // Get venue name from the venueNames array or use default
        const venueName = venueNames[venueId - 1] || `Venue ${venueId}`;
        foundVenue = getDefaultVenueData(venueId, venueName);
      }
      
      setVenue(foundVenue);
      setLoading(false);
    } catch (error) {
      console.error("Error loading venue:", error);
      setVenue(null);
      setLoading(false);
    }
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
          <p className="text-gray-600 mb-6">The venue you're looking for doesn't exist.</p>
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
    const total = travelers * venue.price;
    navigate("/booking", {
      state: {
        date,
        travelers,
        time: selectedTime,
        venueName: venue.name,
        price: venue.price,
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

  // Get related venues (exclude current venue)
  const relatedVenues = venuesData.filter((v) => v.id !== venue.id).slice(0, 3);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section with Image */}
      <div className="relative">
        <div className="h-[500px] md:h-[600px] w-full relative overflow-hidden">
          {venue.images && venue.images.length > 0 ? (
            <>
              <img
                src={venue.images[currentImageIndex]}
                alt={venue.name}
                className="w-full h-[500px] md:h-[600px] object-cover"
                onError={(e) => {
                  e.target.src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop";
                }}
              />
              {venue.images.length > 1 && (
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
                    {venue.images.map((_, index) => (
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
                <span>{venue.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <FaStar className="text-yellow-400" />
                <span>{venue.rating}</span>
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
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {venue.amenities.map((amenity, index) => (
                  <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
                    {amenity.includes("WiFi") && <FaWifi className="text-[#1E40AF]" />}
                    {amenity.includes("Parking") && <FaParking className="text-[#1E40AF]" />}
                    {amenity.includes("Restaurant") && <FaUtensils className="text-[#1E40AF]" />}
                    <span className="text-gray-700 font-medium">{amenity}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Features */}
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
          </div>

          {/* Right Column - Booking Card */}
          <div className="md:col-span-1">
            <div className="sticky top-6 bg-white rounded-xl border-2 border-gray-100 shadow-2xl p-6 space-y-6">
              <div>
                <div className="text-3xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent mb-2">
                  NPR {venue.price.toLocaleString()}
                </div>
                <p className="text-gray-600">per person</p>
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
                    NPR {(travelers * venue.price).toLocaleString()}
                  </span>
                </div>
                <button 
                  onClick={handleBookNow} 
                  className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white hover:from-[#1E3A8A] hover:to-[#059669] shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all py-6 text-lg font-semibold rounded-lg"
                >
                  Book Now
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Related Venues */}
        {relatedVenues.length > 0 && (
          <div className="mt-16">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
              Similar <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Venues</span>
            </h2>
            <p className="text-center text-gray-600 mb-8">You might also like these venues</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {relatedVenues.map((relatedVenue) => (
                <div key={relatedVenue.id} className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all border border-gray-100 group">
                  <div className="relative overflow-hidden">
                    <img
                      src={relatedVenue.images[0]}
                      alt={relatedVenue.name}
                      className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full flex items-center gap-1">
                      <FaStar className="text-yellow-400" size={12} />
                      <span className="text-sm font-semibold">{relatedVenue.rating}</span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{relatedVenue.name}</h3>
                    <p className="text-gray-600 text-sm mb-3 flex items-center gap-2">
                      <FaMapMarkerAlt className="text-[#10B981]" size={12} />
                      {relatedVenue.location}
                    </p>
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-2xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">
                          NPR {relatedVenue.price.toLocaleString()}
                        </span>
                        <span className="text-gray-600 text-sm">/person</span>
                      </div>
                      <button 
                        onClick={() => navigate(`/venue/${relatedVenue.id}`)}
                        className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white hover:from-[#1E3A8A] hover:to-[#059669] px-4 py-2 rounded-lg font-medium transition-all"
                      >
                        View
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VenueDetails;
