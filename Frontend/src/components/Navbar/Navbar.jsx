import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Clear old localStorage data on first load (one-time migration)
  useEffect(() => {
    if (localStorage.getItem("token") || localStorage.getItem("user")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  }, []);

  const getAuthState = () => {
    const token = sessionStorage.getItem("token");
    const userRaw = sessionStorage.getItem("user");
    const user = userRaw ? JSON.parse(userRaw) : null;
    return { token, user };
  };

  const [{ token, user }, setAuth] = useState(getAuthState);
  const normalizedRole = typeof user?.role === "string" ? user.role.trim().toLowerCase() : "";
  const isAdmin = normalizedRole === "admin";
  const isVendor = normalizedRole === "vendor";

  // Update Navbar when route changes (simple + works in same tab)
  useEffect(() => {
    setAuth(getAuthState());
  }, [location.pathname]);

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    setAuth(getAuthState());
    setIsMobileMenuOpen(false);
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/40 bg-white/85 shadow-lg shadow-slate-900/5 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex justify-between items-center h-20">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2 group">
          <div className="w-10 h-10 bg-gradient-to-br from-[#1E40AF] via-[#10B981] to-[#14B8A6] rounded-xl flex items-center justify-center transform group-hover:scale-105 transition-transform shadow-md">
            <span className="text-white font-bold text-xl">L</span>
          </div>
          <span className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">
            Lumina
          </span>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex space-x-7 lg:space-x-10 font-semibold">
          <Link to="/" className="text-gray-800 hover:text-[#1E40AF] transition-colors relative group">
            Home
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#10B981] group-hover:w-full transition-all duration-300"></span>
          </Link>
          <Link to="/venue" className="text-gray-800 hover:text-[#1E40AF] transition-colors relative group">
            Venues
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#10B981] group-hover:w-full transition-all duration-300"></span>
          </Link>
          <Link to="/about" className="text-gray-800 hover:text-[#1E40AF] transition-colors relative group">
            About
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#10B981] group-hover:w-full transition-all duration-300"></span>
          </Link>
          <Link to="/contact" className="text-gray-800 hover:text-[#1E40AF] transition-colors relative group">
            Contact
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#10B981] group-hover:w-full transition-all duration-300"></span>
          </Link>
        </nav>

        {/* Right Buttons */}
        <div className="hidden md:flex items-center gap-2 lg:gap-3">
          {token ? (
            <>
              <span className="hidden lg:block max-w-[160px] truncate text-gray-700 font-semibold">
                {user?.name || user?.email || "User"}
              </span>
              {/* Dashboard link - admin */}
              {isAdmin && (
                <Link
                  to="/admin-dashboard"
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#14B8A6] text-white font-semibold hover:from-[#059669] hover:to-[#0D9488] transition-all shadow-md hover:shadow-lg whitespace-nowrap"
                >
                  Dashboard
                </Link>
              )}
              {/* Vendor Dashboard link - vendor */}
              {isVendor && (
                <Link
                  to="/vendor-dashboard"
                  className="px-4 py-2.5 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100 hover:text-emerald-800 transition-all shadow-sm hover:shadow-md whitespace-nowrap"
                >
                  Vendor Dashboard
                </Link>
              )}
              {/* My Bookings - all logged-in users */}
              <Link
                to="/user-dashboard"
                className="px-4 py-2.5 rounded-xl border-2 border-[#1E40AF] text-[#1E40AF] font-semibold hover:bg-[#1E40AF] hover:text-white transition-all whitespace-nowrap"
              >
                My Bookings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2.5 rounded-xl border-2 border-gray-200 text-gray-800 font-semibold hover:border-[#1E40AF] hover:text-[#1E40AF] transition-all shadow-sm hover:shadow-md whitespace-nowrap"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="px-6 py-2.5 rounded-xl bg-black text-white font-semibold transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Login
            </Link>
          )}
        </div>

        {/* Mobile Hamburger */}
        <div className="md:hidden flex items-center">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="text-gray-700 focus:outline-none"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white/95 border-t border-gray-100 shadow-xl backdrop-blur-xl">
          <div className="px-4 pt-6 pb-8 space-y-4 flex flex-col">
            <Link to="/" className="py-3 font-semibold text-gray-800 hover:text-[#1E40AF] transition border-b border-gray-100" onClick={() => setIsMobileMenuOpen(false)}>
              Home
            </Link>
            <Link to="/venue" className="py-3 font-semibold text-gray-800 hover:text-[#1E40AF] transition border-b border-gray-100" onClick={() => setIsMobileMenuOpen(false)}>
              Venues
            </Link>
            <Link to="/about" className="py-3 font-semibold text-gray-800 hover:text-[#1E40AF] transition border-b border-gray-100" onClick={() => setIsMobileMenuOpen(false)}>
              About
            </Link>
            <Link to="/contact" className="py-3 font-semibold text-gray-800 hover:text-[#1E40AF] transition border-b border-gray-100" onClick={() => setIsMobileMenuOpen(false)}>
              Contact
            </Link>
            {token ? (
              <>
                <div className="pt-2 text-gray-700 font-semibold">
                  {user?.name || user?.email || "User"}
                </div>
                {/* Dashboard link - admin */}
                {isAdmin && (
                  <Link
                    to="/admin-dashboard"
                    className="mt-4 py-3 px-6 rounded-lg bg-gradient-to-r from-[#10B981] to-[#14B8A6] text-white font-semibold text-center hover:from-[#059669] hover:to-[#0D9488] transition shadow-md"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                )}
                {/* Vendor Dashboard link - vendor */}
                {isVendor && (
                  <Link
                    to="/vendor-dashboard"
                    className="mt-4 py-3 px-6 rounded-lg border-2 border-emerald-600 bg-emerald-50 text-emerald-700 font-semibold text-center hover:bg-emerald-100 hover:text-emerald-800 transition shadow-sm"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Vendor Dashboard
                  </Link>
                )}
                <Link
                  to="/user-dashboard"
                  className="mt-4 py-3 px-6 rounded-lg border-2 border-[#1E40AF] text-[#1E40AF] font-semibold text-center hover:bg-[#1E40AF] hover:text-white transition"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  My Bookings
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-4 py-3 px-6 rounded-lg border-2 border-gray-200 text-gray-800 font-semibold text-center hover:border-[#1E40AF] hover:text-[#1E40AF] transition shadow-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="mt-4 py-3 px-6 rounded-lg bg-black text-white font-semibold text-center transition shadow-lg"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
