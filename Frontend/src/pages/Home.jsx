import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Users, Calendar, Search } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/navigation";

/* ---------- Image Slider Component ---------- */
const ImageGrid = ({ images }) => {
  return (
    <div className="container mx-auto px-6 mt-12">
      <Swiper
        modules={[Autoplay, Pagination, Navigation]}
        spaceBetween={24}
        slidesPerView={1}
        centeredSlides={true}       // ✅ Center slides for smooth sliding
        autoplay={{ delay: 2500, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        navigation
        loop
        speed={800}                 // ✅ Smooth transition
        breakpoints={{
          640: { slidesPerView: 1.5 },   // ✅ Show partial slides on mobile
          1024: { slidesPerView: 2.5 },  // ✅ Show partial slides on desktop
        }}
        className="pb-12"
      >
        {images.map((image, index) => (
          <SwiperSlide key={index}>
            <div className="rounded-2xl overflow-hidden bg-white shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-2">
              <img
                src={image.url}
                alt={image.alt}
                className="w-full h-[220px] object-cover"
              />
              <div className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] p-4 text-center text-white font-semibold">
                {image.alt}
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

/* ---------- Map Component ---------- */
// Map component temporarily disabled - can be enabled when Google Maps API key is configured

/* ---------- Home Page ---------- */
const HomePage = () => {
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const [location, setLocation] = useState("Kathmandu");
  const [guests, setGuests] = useState(2);
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().slice(0, 10);
  });

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (location?.trim()) params.set("city", location.trim());
    if (guests >= 1) params.set("guests", String(guests));
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    navigate(`/venue?${params.toString()}`);
  };

  const popularVenues = [
    {
      url: "https://images.unsplash.com/photo-1566073771259-6a8506099945",
      alt: "The Soltee Kathmandu",
    },
    {
      url: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa",
      alt: "Hyatt Hotel",
    },
    {
      url: "https://images.unsplash.com/photo-1505409859467-3a796fd5798e",
      alt: "Conference Hall",
    },
  ];

  const featuredVenues = [
    {
      url: "https://images.unsplash.com/photo-1519167758481-83f29da8c1b8",
      alt: "Luxury Venue",
    },
    {
      url: "https://images.unsplash.com/photo-1540541338287-41700207dee6",
      alt: "Garden Venue",
    },
    {
      url: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3",
      alt: "Modern Hall",
    },
  ];

  return (
    <div className="bg-white min-h-screen">

      {/* ---------- HERO ---------- */}
      <div className="bg-gradient-to-br from-gray-50 via-white to-gray-50">
        <div className="max-w-7xl mx-auto px-6 py-24 grid md:grid-cols-2 gap-16 items-center">
          <div className="space-y-6">
            <div className="inline-block px-4 py-2 bg-gradient-to-r from-[#10B981] to-[#14B8A6] rounded-full text-white text-sm font-semibold mb-4">
              Premium Venue Booking
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 leading-tight">
              Discover{" "}
              <span className="bg-gradient-to-r from-[#1E40AF] via-[#10B981] to-[#14B8A6] bg-clip-text text-transparent">
                Exceptional
              </span>{" "}
              Venues
            </h1>
            <p className="mt-6 text-gray-600 text-lg leading-relaxed">
              Experience the finest venues for weddings, corporate events, and celebrations. 
              Book with <span className="font-semibold text-[#1E40AF]">Lumina</span> and create unforgettable moments.
            </p>

            <div className="flex gap-4 mt-8">
              <button
                type="button"
                onClick={() => navigate("/venue")}
                className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white px-8 py-4 rounded-lg font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all"
              >
                Explore Venues
              </button>
              <button className="border-2 border-[#1E40AF] text-[#1E40AF] px-8 py-4 rounded-lg font-semibold hover:bg-[#1E40AF] hover:text-white transition-all">
                Learn More
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-[#1E40AF] to-[#10B981] rounded-3xl transform rotate-3 opacity-10"></div>
            <img
              src="https://images.unsplash.com/photo-1551882547-ff40c63fe5fa"
              alt="Premium Venue"
              className="relative rounded-3xl shadow-2xl h-[500px] w-full object-cover"
            />
          </div>
        </div>

        {/* ---------- SEARCH BAR ---------- */}
        <div className="max-w-6xl mx-auto px-6 pb-20 -mt-10">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-8 grid md:grid-cols-5 gap-6 items-end">
            <div>
              <label className="flex items-center text-sm font-semibold text-gray-700 gap-2 mb-2">
                <MapPin size={16} className="text-[#10B981]" /> Location
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full text-lg font-semibold outline-none border-b-2 border-gray-200 focus:border-[#1E40AF] transition-colors pb-2"
                placeholder="Enter location"
              />
            </div>

            <div>
              <label className="flex items-center text-sm font-semibold text-gray-700 gap-2 mb-2">
                <Users size={16} className="text-[#10B981]" /> Guests
              </label>
              <input
                type="number"
                min={1}
                value={guests}
                onChange={(e) => setGuests(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full text-lg font-semibold outline-none border-b-2 border-gray-200 focus:border-[#1E40AF] transition-colors pb-2"
                placeholder="Number of guests"
              />
            </div>

            <div>
              <label className="flex items-center text-sm font-semibold text-gray-700 gap-2 mb-2">
                <Calendar size={16} className="text-[#10B981]" /> Check-in
              </label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                min={today}
                className="w-full text-lg font-semibold outline-none border-b-2 border-gray-200 focus:border-[#1E40AF] transition-colors pb-2"
              />
            </div>

            <div>
              <label className="flex items-center text-sm font-semibold text-gray-700 gap-2 mb-2">
                <Calendar size={16} className="text-[#10B981]" /> Check-out
              </label>
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                min={checkIn || today}
                className="w-full text-lg font-semibold outline-none border-b-2 border-gray-200 focus:border-[#1E40AF] transition-colors pb-2"
              />
            </div>

            <button
              onClick={handleSearch}
              type="button"
              className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:from-[#1E3A8A] hover:to-[#059669] transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              <Search size={18} /> Search
            </button>
          </div>
        </div>
      </div>

      {/* ---------- POPULAR ---------- */}
      <section className="bg-white py-24">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Most Popular <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Venues</span>
          </h2>
          <p className="text-gray-600 text-lg">
            Discover venues loved by our users
          </p>
        </div>
        <ImageGrid images={popularVenues} />
      </section>

      {/* ---------- FEATURED ---------- */}
      <section className="bg-gradient-to-br from-gray-50 to-white py-24">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Featured <span className="bg-gradient-to-r from-[#10B981] to-[#14B8A6] bg-clip-text text-transparent">Venues</span>
          </h2>
          <p className="text-gray-600 text-lg">
            Premium locations for your special events
          </p>
        </div>
        <ImageGrid images={featuredVenues} />
      </section>

      {/* ---------- VENUE MAP ---------- */}
      {/* Temporarily commented out - Enable when Google Maps API key is configured */}
      {/* 
      <section className="bg-white py-20">
        <h2 className="text-4xl font-bold text-center text-gray-800">
          Explore Venue Locations
        </h2>
        <p className="text-center text-gray-600 mt-3">
          Find venues on the map for easy navigation
        </p>
        <div className="max-w-6xl mx-auto px-6 mt-12">
          Map will be displayed here when API key is configured
        </div>
      </section>
      */}

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="bg-white py-20">
        <h2 className="text-4xl font-bold text-center text-gray-800">
          How It Works
        </h2>

        <div className="grid md:grid-cols-3 gap-8 mt-12 max-w-6xl mx-auto px-6">
          {[
            {
              title: "Search",
              desc: "Find the perfect venue based on your needs.",
              icon: "🔍",
            },
            {
              title: "Book",
              desc: "Choose your date and book instantly.",
              icon: "📅",
            },
            {
              title: "Celebrate",
              desc: "Enjoy your event stress-free.",
              icon: "🎉",
            },
          ].map((item, i) => (
            <div
              key={i}
              className="bg-white p-8 rounded-2xl text-center shadow-lg hover:shadow-2xl transition-all border border-gray-100 hover:border-[#10B981] group"
            >
              <div className="text-5xl mb-4 transform group-hover:scale-110 transition-transform">{item.icon}</div>
              <h3 className="text-2xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">
                {item.title}
              </h3>
              <p className="mt-4 text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- TESTIMONIALS ---------- */}
      <section className="bg-white py-24">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            What Our <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Users</span> Say
          </h2>
          <p className="text-gray-600 text-lg">Trusted by thousands of satisfied customers</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mt-12 max-w-5xl mx-auto px-6">
          {[
            {
              name: "Sujata",
              comment:
                "Found the perfect wedding venue in minutes. Amazing experience!",
            },
            {
              name: "Arjun",
              comment:
                "Very smooth booking process. Perfect for corporate events.",
            },
          ].map((t, i) => (
            <div
              key={i}
              className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all border border-gray-100"
            >
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, idx) => (
                  <span key={idx} className="text-[#10B981] text-xl">★</span>
                ))}
              </div>
              <p className="italic text-gray-700 text-lg leading-relaxed">
                "{t.comment}"
              </p>
              <p className="mt-6 text-[#1E40AF] font-semibold text-lg">
                — {t.name}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="bg-gradient-to-r from-[#1E40AF] via-[#2563EB] to-[#10B981] text-white py-24 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative z-10 max-w-4xl mx-auto px-6">
          <h2 className="text-4xl md:text-6xl font-bold mb-6">
            Ready to Host Your Event?
          </h2>
          <p className="mt-6 text-xl text-gray-100 mb-8">
            Join thousands of users booking with <span className="font-bold">Lumina</span>.
          </p>
          <button className="mt-8 bg-white text-[#1E40AF] px-12 py-5 rounded-lg font-bold text-lg shadow-2xl hover:shadow-3xl hover:scale-105 transition-all transform">
            Get Started Now
          </button>
        </div>
      </section>
    </div>
  );
};

export default HomePage;