import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaGoogle, FaFacebook, FaUser, FaEnvelope, FaLock, FaPhone, FaCheckCircle } from "react-icons/fa";
import { Eye, EyeOff } from "lucide-react";

const hotelInteriorImage = "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1200&h=1600&fit=crop";

const Register = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [successMessage, setSuccessMessage] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false); // Added loading state
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validatePassword = (password) => {
    const strongPasswordRegex = /^(?=.*[A-Z])(?=.*[@#$%^&*!]).{8,}$/;
    return strongPasswordRegex.test(password);
  };

  const validatePhone = (phone) => {
    const phoneRegex = /^[0-9]{10,15}$/;
    return phoneRegex.test(phone);
  };

  const getPasswordStrength = (password) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[@#$%^&*!]/.test(password)) strength++;
    return strength;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    // Validate all fields
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword || !formData.phone) {
      setErrorMessage("All fields are required!");
      setIsLoading(false);
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setErrorMessage("Please enter a valid email address!");
      setIsLoading(false);
      return;
    }

    // Validate phone
    if (!validatePhone(formData.phone)) {
      setErrorMessage("Please enter a valid phone number (10-15 digits)!");
      setIsLoading(false);
      return;
    }

    // Validate password
    if (!validatePassword(formData.password)) {
      setErrorMessage("Password must be at least 8 characters long and include at least one uppercase letter and one special character (@#$%^&*!)");
      setIsLoading(false);
      return;
    }

    // Check password match
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match!");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(true);
        setTimeout(() => {
          navigate("/login", { 
            state: { 
              registeredEmail: formData.email,
              autoFill: true 
            } 
          });
        }, 2000);
      } else {
        setErrorMessage(data.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      setErrorMessage("An error occurred. Please try again.");
      console.error("Error during registration:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(formData.password);
  const passwordStrengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  const passwordStrengthColors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-blue-500", "bg-green-500"];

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
                Join Thousands of Happy Customers
              </h2>
              <p className="text-xl leading-relaxed max-w-md !text-white/95">
                Create your account and start booking premium venues for your special events. Experience seamless booking with Lumina.
              </p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <FaCheckCircle className="!text-white" size={20} />
                <span className="!text-white">Secure and fast registration</span>
              </div>
              <div className="flex items-center space-x-3">
                <FaCheckCircle className="!text-white" size={20} />
                <span className="!text-white">Access to premium venues</span>
              </div>
              <div className="flex items-center space-x-3">
                <FaCheckCircle className="!text-white" size={20} />
                <span className="!text-white">Exclusive deals and offers</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Registration Form */}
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
                Create Your Account
              </h2>
              <p className="text-gray-600">
                Join Lumina and start booking premium venues
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name Field */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <FaUser className="inline mr-2 text-[#1E40AF]" size={14} />
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Email Field */}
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
                  placeholder="john@example.com"
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Phone Field */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <FaPhone className="inline mr-2 text-[#1E40AF]" size={14} />
                  Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="9801234567"
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Password Field */}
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
                    placeholder="Create a strong password"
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
                {formData.password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[...Array(5)].map((_, i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded ${
                            i < passwordStrength
                              ? passwordStrengthColors[passwordStrength - 1]
                              : "bg-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-gray-600">
                      Password strength: {passwordStrengthLabels[passwordStrength - 1] || "Very Weak"}
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <FaLock className="inline mr-2 text-[#1E40AF]" size={14} />
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    className="w-full px-4 py-3 pr-12 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-[#1E40AF]"
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white py-4 rounded-lg font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all ${
                  isLoading ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {isLoading ? 'Creating Account...' : 'Create Account'}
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

              {/* Social Login Buttons */}
              <div className="flex gap-3">
                <button 
                  type="button"
                  className="flex-1 flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:border-[#1E40AF] hover:text-[#1E40AF] transition-all"
                  disabled={isLoading}
                >
                  <FaGoogle className="text-red-500" /> Google
                </button>
                <button 
                  type="button"
                  className="flex-1 flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:border-[#1E40AF] hover:text-[#1E40AF] transition-all"
                  disabled={isLoading}
                >
                  <FaFacebook className="text-blue-600" /> Facebook
                </button>
              </div>

              {/* Success Message */}
              {successMessage && (
                <div className="p-4 bg-gradient-to-r from-[#10B981] to-[#14B8A6] text-white rounded-lg text-center font-semibold">
                  <FaCheckCircle className="inline mr-2" />
                  Registration Successful! Redirecting to Login...
                </div>
              )}

              {/* Error Message */}
              {errorMessage && (
                <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-lg text-center">
                  {errorMessage}
                </div>
              )}

              {/* Login Link */}
              <p className="text-center text-gray-600 text-sm">
                Already have an account? {" "}
                <Link to="/login" className="font-semibold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent hover:underline">
                  Sign In
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;