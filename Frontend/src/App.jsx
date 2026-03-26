import React from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import { CompareProvider } from './context/CompareContext'
import Layout from './pages/Layout'
import HomePage from './pages/Home'
import AboutUs from './pages/About'
import Blog from './pages/Blog'
import PlaceROute from './pages/PlaceRoute'
import Venue from './pages/Venue'
import VenueDetails from './pages/VenueDetails'
import Compare from './pages/Compare'
import ContactUs from './pages/Contactus'
import LoginPage from './pages/Login'
import Register from './pages/Register'
import NoPage from './pages/NoPage'
import BookingForm from './pages/BookingForm'
import KhaltiCallback from './pages/KhaltiCallback'
import AdminDashboard from './components/Admin/AdminDashboard'
import OAuthSuccess from './pages/OAuthSuccess'
import VendorRegister from './pages/VendorRegister'
import VendorDashboard from './pages/VendorDashboard'
import UserDashboard from './pages/UserDashboard'
import InvoicePage from './pages/InvoicePage'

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

// Protected User Route (any logged-in user for "My Bookings")
const UserRoute = ({ children }) => {
  const token = sessionStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const App = () => {
  return (
    <BrowserRouter>
      <CompareProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutUs />} />
            <Route path="blog" element={<Blog />} />
            <Route path="place" element={<PlaceROute />} />
            <Route path="venue" element={<Venue />} />
            <Route path="venue/:id" element={<VenueDetails />} />
            <Route path="compare" element={<Compare />} />
          <Route path="contact" element={<ContactUs />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<Register />} />
          <Route path="oauth-success" element={<OAuthSuccess />} />
          <Route path="booking" element={<BookingForm />} />
          <Route path="payment/khalti/callback" element={<KhaltiCallback />} />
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
        {/* User Dashboard - My Bookings (logged-in users) */}
        <Route 
          path="/user-dashboard" 
            element={
              <UserRoute>
                <UserDashboard />
              </UserRoute>
            } 
          />
        {/* Invoice page (logged-in users) */}
        <Route
          path="/invoice"
          element={
            <UserRoute>
              <InvoicePage />
            </UserRoute>
          }
        />
        </Routes>
      </CompareProvider>
    </BrowserRouter>
  )
}

export default App
