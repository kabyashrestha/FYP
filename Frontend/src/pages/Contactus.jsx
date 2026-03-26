import React, { useState } from 'react';

const image = "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&h=600&fit=crop";

const ContactUs = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevState => ({
      ...prevState,
      [name]: value
    }));
  };

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("http://127.0.0.1:3001/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to send message");
      }
      alert('Thank you for your message! We will get back to you soon.');
      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      alert(error?.message || "Failed to send message");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-white py-5">
      {/* Top Banner with Outdoor Image */}
      <div
        className="relative h-96 w-full bg-cover bg-center flex items-center justify-center"
        style={{ backgroundImage: `url(${image})` }}
      >
        <div className="absolute inset-0" style={{ backgroundColor: "rgba(255, 255, 255, 0.35)" }}></div>
        <div className="relative z-10 text-center px-4">
          <h1 className="text-black text-5xl md:text-6xl font-bold mb-4">
            Get in Touch
          </h1>
          <p className="text-black text-xl">We'd love to hear from you</p>
        </div>
      </div>

      {/* Contact Section */}
      <div className="flex flex-col md:flex-row p-8 md:p-16 max-w-7xl mx-auto gap-12">
        {/* Left Side - Info */}
        <div className="w-full md:w-1/3 space-y-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              Contact <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Information</span>
            </h2>
            <p className="text-gray-600 leading-relaxed">
              Have questions? We're here to help. Reach out to us and we'll respond as soon as possible.
            </p>
          </div>
          <div className="space-y-4">
            <div className="p-4 bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-100">
              <h3 className="font-semibold text-[#1E40AF] mb-2">Email</h3>
              <p className="text-gray-600">info@lumina.com</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-100">
              <h3 className="font-semibold text-[#10B981] mb-2">Phone</h3>
              <p className="text-gray-600">+977 015708624</p>
            </div>
          </div>
        </div>

        {/* Right Side - Contact Form */}
        <div className="w-full md:w-2/3">
          <div className="bg-white rounded-2xl p-8 md:p-10 shadow-xl border border-gray-100">
            <h2 className="text-3xl md:text-4xl font-bold mb-2 text-gray-900">
              Send us a <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Message</span>
            </h2>
            <p className="text-gray-600 mb-8">Fill out the form below and we'll get back to you</p>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Your Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Your Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Your Message</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Tell us how we can help..."
                  rows="5"
                  className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors resize-none"
                  required
                ></textarea>
              </div>
              <div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white py-4 px-6 rounded-lg hover:from-[#1E3A8A] hover:to-[#059669] transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 text-lg font-semibold"
                >
                  {submitting ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactUs;