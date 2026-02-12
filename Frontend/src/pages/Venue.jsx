import React, { useEffect, useMemo, useState } from 'react';
import { motion } from "framer-motion";
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';

// Use relative URL so Vite proxy forwards to backend; fallback for when proxy isn't used
const API_BASE = "/api/venues";
const API_FALLBACK = "http://127.0.0.1:3001/api/venues";
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop";

// Pagination setup - Show 8 venues per page
const venuesPerPage = 9;

const Venue = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const cityParam = searchParams.get("city") || "";
  const guestsParam = parseInt(searchParams.get("guests"), 10) || 0;
  const checkInParam = searchParams.get("checkIn") || "";
  const checkOutParam = searchParams.get("checkOut") || "";

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [priceRange, setPriceRange] = useState([0, 500000]);
  const [showFilters, setShowFilters] = useState(false);
  const [availabilityByVenue, setAvailabilityByVenue] = useState({});
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const url = cityParam ? `${API_BASE}?city=${encodeURIComponent(cityParam)}` : API_BASE;
    const urlFallback = cityParam ? `${API_FALLBACK}?city=${encodeURIComponent(cityParam)}` : API_FALLBACK;

    const load = async () => {
      try {
        setLoading(true);
        setError("");
        let res = await fetch(url);
        let data;
        try {
          data = await res.json();
        } catch {
          data = null;
        }
        if (!res.ok || !Array.isArray(data)) {
          res = await fetch(urlFallback);
          try {
            data = await res.json();
          } catch {
            data = [];
          }
        }
        if (!cancelled) {
          setVenues(Array.isArray(data) ? data : []);
          if (!res?.ok) setError("Could not load venues. Is the backend running on port 3001?");
        }
      } catch (e) {
        if (!cancelled) setError(e?.message || "Failed to load venues");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [cityParam]);

  const venueIds = useMemo(() => venues.map((v) => v._id).join(","), [venues]);

  // When we have checkIn + guests and venues are loaded, fetch availability for each venue (check-in date)
  useEffect(() => {
    if (!checkInParam || guestsParam < 1 || venues.length === 0) {
      setAvailabilityByVenue({});
      return;
    }
    let cancelled = false;
    const dateStr = checkInParam.slice(0, 10);
    setAvailabilityLoading(true);
    const fetchAvailability = (base) =>
      Promise.all(
        venues.map((v) =>
          fetch(`${base}/${v._id}/availability?date=${encodeURIComponent(dateStr)}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        )
      );
    fetchAvailability(API_BASE).then((results) => {
      if (cancelled) return;
      const allOk = results.every((r) => r && typeof r.remaining === "number");
      if (!allOk) {
        fetchAvailability(API_FALLBACK).then((resultsFallback) => {
          if (cancelled) return;
          const map = {};
          venues.forEach((v, i) => {
            map[v._id] = resultsFallback[i] || results[i] || null;
          });
          setAvailabilityByVenue(map);
          setAvailabilityLoading(false);
        });
        return;
      }
      if (cancelled) return;
      const map = {};
      venues.forEach((v, i) => {
        map[v._id] = results[i] || null;
      });
      setAvailabilityByVenue(map);
      setAvailabilityLoading(false);
    });
    return () => { cancelled = true; };
  }, [checkInParam, guestsParam, venueIds, venues]);

  const checkInFormatted = checkInParam
    ? new Date(checkInParam + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : "";

  const hasSearchParams = checkInParam && guestsParam >= 1;

  const filteredVenues = useMemo(() => {
    let list = venues.filter((v) => {
      const price = Number(v.pricePerDay);
      if (Number.isNaN(price)) return true;
      return price >= priceRange[0] && price <= priceRange[1];
    });
    if (hasSearchParams && Object.keys(availabilityByVenue).length > 0) {
      list = list.filter((v) => {
        const av = availabilityByVenue[v._id];
        if (!av) return false;
        return av.remaining >= guestsParam;
      });
    }
    return list;
  }, [venues, priceRange, hasSearchParams, availabilityByVenue, guestsParam]);

  // Calculate the index of the first and last venues on the current page
  const indexOfLastVenue = currentPage * venuesPerPage;
  const indexOfFirstVenue = indexOfLastVenue - venuesPerPage;
  const currentVenues = filteredVenues.slice(indexOfFirstVenue, indexOfLastVenue);

  // Change page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Total pages calculation
  const totalPages = Math.max(1, Math.ceil(filteredVenues.length / venuesPerPage));

  const handlePriceChange = (index, value) => {
    const newRange = [...priceRange];
    newRange[index] = parseInt(value);
    if (index === 0 && newRange[0] > newRange[1]) {
      newRange[1] = newRange[0];
    } else if (index === 1 && newRange[1] < newRange[0]) {
      newRange[0] = newRange[1];
    }
    setPriceRange(newRange);
  };

  return (
    <div className="min-h-screen bg-white py-12">
      {/* Header Section */}
      <div className="max-w-7xl mx-auto px-6 mb-12">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-block px-4 py-2 bg-gradient-to-r from-[#10B981] to-[#14B8A6] rounded-full text-white text-sm font-semibold mb-4">
            Premium Venues
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4">
            Discover <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Exceptional</span> Venues
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Browse through our curated collection of premium venues for your special events
          </p>
        </motion.div>

        {/* Search results banner: venues with availability for X guests on date */}
        {hasSearchParams && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-gradient-to-r from-[#1E40AF]/10 to-[#10B981]/10 border border-[#1E40AF]/20"
          >
            {availabilityLoading ? (
              <p className="text-gray-700 font-medium">Checking availability for {guestsParam} guest{guestsParam !== 1 ? "s" : ""} on {checkInFormatted}…</p>
            ) : (
              <p className="text-gray-800 font-semibold">
                Showing venues with capacity for <span className="text-[#1E40AF]">{guestsParam}</span> guest{guestsParam !== 1 ? "s" : ""} on <span className="text-[#10B981]">{checkInFormatted}</span>
                {cityParam && <> in <span className="text-[#1E40AF]">{cityParam}</span></>}.
              </p>
            )}
          </motion.div>
        )}

        {/* Filter Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-8">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-2 text-gray-700 hover:text-[#1E40AF] transition-colors font-semibold mb-4"
          >
            <SlidersHorizontal size={20} />
            <span>Filters</span>
          </button>

          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-6 pt-4 border-t border-gray-100"
            >
              {/* Price Range Slider */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-4">
                  Price Range: NPR {priceRange[0].toLocaleString()} - NPR {priceRange[1].toLocaleString()}
                </label>
                <div className="space-y-4">
                  <div className="relative">
                    <input
                      type="range"
                      min="0"
                      max="500000"
                      step="1000"
                      value={Math.min(priceRange[0], 500000)}
                      onChange={(e) => handlePriceChange(0, e.target.value)}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1E40AF]"
                      style={{
                        background: `linear-gradient(to right, #1E40AF 0%, #1E40AF ${(priceRange[0] / 500000) * 100}%, #E5E7EB ${(priceRange[0] / 500000) * 100}%, #E5E7EB 100%)`
                      }}
                    />
                  </div>
                  <div className="relative">
                    <input
                      type="range"
                      min="0"
                      max="500000"
                      step="1000"
                      value={Math.min(priceRange[1], 500000)}
                      onChange={(e) => handlePriceChange(1, e.target.value)}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#10B981]"
                      style={{
                        background: `linear-gradient(to right, #E5E7EB 0%, #E5E7EB ${(priceRange[1] / 500000) * 100}%, #10B981 ${(priceRange[1] / 500000) * 100}%, #10B981 100%)`
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>NPR 0</span>
                    <span>NPR 5,00,000</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Venue Cards */}
      <div className="max-w-7xl mx-auto px-6">
        {loading ? (
          <div className="py-24 text-center text-gray-600 font-semibold">Loading venues...</div>
        ) : error ? (
          <div className="py-24 text-center">
            <p className="text-red-600 font-semibold">{error}</p>
            <p className="text-gray-500 mt-2">Make sure backend is running and venues are approved.</p>
          </div>
        ) : currentVenues.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-gray-600 font-semibold">
              {hasSearchParams && !availabilityLoading
                ? `No venues with availability for ${guestsParam} guest${guestsParam !== 1 ? "s" : ""} on ${checkInFormatted}. Try different dates or location.`
                : "No venues found."}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-8">
          {currentVenues.map((venue) => (
            <motion.div
              key={venue._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -8 }}
              className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 group cursor-pointer"
              onClick={() => navigate(`/venue/${venue._id}`, { state: hasSearchParams ? { date: checkInParam, travelers: guestsParam } : undefined })}
            >
              {/* Image */}
              <div className="relative overflow-hidden">
                <img
                  src={venue.images?.[0] || FALLBACK_IMAGE}
                  alt={venue.name}
                  className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-300"
                  onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#1E40AF] transition-colors">
                  {venue.name}
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  {venue.city}{venue.category?.name ? ` • ${venue.category.name}` : ""}
                </p>

                {/* Reserve Button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/venue/${venue._id}`, { state: hasSearchParams ? { date: checkInParam, travelers: guestsParam } : undefined });
                  }}
                  className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all hover:from-[#1E3A8A] hover:to-[#059669]"
                >
                  Reserve Now
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
        )}
      </div>

      {/* Page Numbers Pagination */}
      <div className="flex justify-center items-center mt-16 mb-8">
        <div className="flex space-x-2">
          {/* Previous Button */}
          <button
            onClick={() => paginate(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              currentPage === 1
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white text-[#1E40AF] hover:bg-[#1E40AF] hover:text-white border-2 border-[#1E40AF]'
            }`}
          >
            Previous
          </button>

          {/* Page Numbers */}
          {[...Array(totalPages)].map((_, index) => {
            const pageNum = index + 1;
            // Show first page, last page, current page, and pages around current
            if (
              pageNum === 1 ||
              pageNum === totalPages ||
              (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
            ) {
              return (
                <button
                  key={pageNum}
                  onClick={() => paginate(pageNum)}
                  className={`px-4 py-2 mx-1 rounded-lg font-semibold transition-all ${
                    currentPage === pageNum
                      ? 'bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white shadow-lg'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  {pageNum}
                </button>
              );
            } else if (
              pageNum === currentPage - 2 ||
              pageNum === currentPage + 2
            ) {
              return <span key={pageNum} className="px-2 text-gray-400">...</span>;
            }
            return null;
          })}

          {/* Next Button */}
          <button
            onClick={() => paginate(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              currentPage === totalPages
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white text-[#1E40AF] hover:bg-[#1E40AF] hover:text-white border-2 border-[#1E40AF]'
            }`}
          >
            Next
          </button>
        </div>
      </div>

      {/* Link to About Page */}
      <div className="text-center mt-12 pb-8">
        <Link to="/about" className="text-lg font-semibold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent hover:from-[#1E3A8A] hover:to-[#059669] transition-all">
          Learn more about us →
        </Link>
      </div>
    </div>
  );
};

export default Venue;
