import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaGoogle, FaEnvelope, FaLock, FaCheckCircle } from "react-icons/fa";
import { Eye, EyeOff } from "lucide-react";
import useLogin from './useLogin';

const hotelInteriorImage = "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1200&h=1600&fit=crop";

const LoginPage = () => {
  const location = useLocation();
  const [formData, setFormData] = useState({
    email: location.state?.registeredEmail || "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const { successMessage, handleSubmit, isLoading, error } = useLogin();

  // Clear any existing session when visiting login page
  useEffect(() => {
    // Clear sessionStorage
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    // Also clear old localStorage data (migration cleanup)
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmitWrapper = async (e) => {
    e.preventDefault();
    await handleSubmit(e, formData);
  };

  return (
    <div className="min-h-screen bg-white flex">
      {/* Left Side - Hotel Interior Image */}
      <div className="hidden lg:flex lg:w-1/2 relative">
        <div 
          className="w-full h-full bg-cover bg-center"
          style={{ backgroundImage: `url(${hotelInteriorImage})` }}
        >
          <div className="absolute inset-0" style={{ backgroundColor: "rgba(0, 0, 0, 0.35)" }}></div>
          <div className="relative z-10 h-full flex flex-col justify-center items-start p-12">
            <div className="mb-8">
              <div className="flex items-center space-x-2 mb-6">
                <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center border border-white/60">
                  <span className="text-black font-bold text-2xl">L</span>
                </div>
                <span className="text-3xl font-bold !text-white">Lumina</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold mb-4 leading-tight !text-white">
                Welcome Back to Lumina
              </h2>
              <p className="text-xl leading-relaxed max-w-md !text-white/95">
                Sign in to your account and continue booking premium venues for your special events. Your journey to unforgettable moments continues here.
              </p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <FaCheckCircle className="!text-white" size={20} />
                <span className="!text-white">Secure and fast login</span>
              </div>
              <div className="flex items-center space-x-3">
                <FaCheckCircle className="!text-white" size={20} />
                <span className="!text-white">Access your booking history</span>
              </div>
              <div className="flex items-center space-x-3">
                <FaCheckCircle className="!text-white" size={20} />
                <span className="!text-white">Manage your reservations</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 bg-gradient-to-br from-gray-50 to-white">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-2 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-[#1E40AF] via-[#10B981] to-[#14B8A6] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">L</span>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Lumina</span>
          </div>

          <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-100">
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                Welcome Back
              </h2>
              <p className="text-gray-600">
                Sign in to your account to continue
              </p>
            </div>

            <form onSubmit={handleSubmitWrapper} className="space-y-5">
              {/* Email Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <FaEnvelope className="inline mr-2 text-[#1E40AF]" size={14} />
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="hello@example.com"
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <FaLock className="inline mr-2 text-[#1E40AF]" size={14} />
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className="w-full px-4 py-3 pr-12 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-[#1E40AF]"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {/* Forgot Password Link */}
              <div className="flex justify-end">
                <Link 
                  to="#" 
                  className="text-sm font-semibold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white py-4 rounded-lg font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all ${
                  isLoading ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing In...
                  </span>
                ) : 'Sign In'}
              </button>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              {/* Google Sign In Button */}
              <button 
                type="button"
                onClick={() => window.location.href = "http://localhost:3001/auth/google"}
                className="w-full flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:border-[#1E40AF] hover:text-[#1E40AF] transition-all"
                disabled={isLoading}
              >
                <FaGoogle className="text-red-500" /> Sign in with Google
              </button>

              {/* Success Message */}
              {successMessage && (
                <div className="p-4 bg-gradient-to-r from-[#10B981] to-[#14B8A6] text-white rounded-lg text-center font-semibold">
                  <FaCheckCircle className="inline mr-2" />
                  Success! Redirecting...
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-lg text-center">
                  {error}
                </div>
              )}

              {/* Register Link */}
              <p className="text-center text-gray-600 text-sm">
                Don't have an account? {" "}
                <Link 
                  to="/register" 
                  className="font-semibold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent hover:underline"
                  state={{ returnTo: location.pathname }}
                >
                  Create Account
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;