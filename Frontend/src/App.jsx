import React from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import Layout from './pages/Layout'
import HomePage from './pages/Home'
import AboutUs from './pages/About'
import Blog from './pages/Blog'
import PlaceROute from './pages/PlaceRoute'
import Venue from './pages/Venue'
import VenueDetails from './pages/VenueDetails'
import ContactUs from './pages/Contactus'
import LoginPage from './pages/Login'
import Register from './pages/Register'
import NoPage from './pages/NoPage'
import BookingForm from './pages/BookingForm'
import AdminDashboard from './components/Admin/AdminDashboard'
import OAuthSuccess from './pages/OAuthSuccess'
import VendorRegister from './pages/VendorRegister'
import VendorDashboard from './pages/VendorDashboard'

// Protected Admin Route
const AdminRoute = ({ children }) => {
  const user = JSON.parse(sessionStorage.getItem('user') || '{}');
  const token = sessionStorage.getItem('token');
  
  if (!token || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Protected Vendor Route
const VendorRoute = ({ children }) => {
  const user = JSON.parse(sessionStorage.getItem('user') || '{}');
  const token = sessionStorage.getItem('token');
  
  if (!token || user.role !== 'vendor') {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutUs />} />
          <Route path="blog" element={<Blog />} />
          <Route path="place" element={<PlaceROute />} />
          <Route path="venue" element={<Venue />} />
          <Route path="venue/:id" element={<VenueDetails />} />
          <Route path="contact" element={<ContactUs />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<Register />} />
          <Route path="oauth-success" element={<OAuthSuccess />} />
          <Route path="booking" element={<BookingForm />} />
          <Route path="vendor-register" element={<VendorRegister />} />
          <Route path="*" element={<NoPage />} />
        </Route>

        {/* Protected Admin Route */}
        <Route 
          path="/admin-dashboard" 
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          } 
        />
        {/* Protected Vendor Route */}
        <Route 
          path="/vendor-dashboard" 
          element={
            <VendorRoute>
              <VendorDashboard />
            </VendorRoute>
          } 
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
