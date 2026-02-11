import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const useLogin = () => {
  const [successMessage, setSuccessMessage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Admin credentials
  const ADMIN_EMAIL = "kabya1@gmail.com";
  const ADMIN_PASSWORD = "Kabyastha1@";

  const handleSubmit = async (e, formData) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccessMessage(false);

    const { email, password } = formData;

    try {
      // Try backend API login first
      const response = await fetch('http://localhost:3001/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Successful backend login - store full user (id, name, email, role) so vendor sees Vendor Dashboard
        sessionStorage.setItem('user', JSON.stringify(data.user));
        sessionStorage.setItem('token', data.token);
        
        setSuccessMessage(true);
        const role = data.user?.role;
        const path = role === 'admin' ? '/admin-dashboard' : role === 'vendor' ? '/vendor-dashboard' : '/';
        setTimeout(() => navigate(path), 1500);
        return;
      }

      // If backend login fails, check admin credentials as fallback
      if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
        const adminUser = {
          id: 'admin-local',
          email: ADMIN_EMAIL,
          name: 'Kabya Admin',
          role: 'admin'
        };
        sessionStorage.setItem('user', JSON.stringify(adminUser));
        sessionStorage.setItem('token', 'admin-jwt-token');
        
        setSuccessMessage(true);
        setTimeout(() => navigate('/admin-dashboard'), 1500);
        return;
      }

      // Neither worked
      throw new Error(data.message || 'Invalid email or password');

    } catch (error) {
      console.error('Login error:', error);
      
      // Final fallback: admin credentials when server is down
      if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
        const adminUser = {
          id: 'admin-local',
          email: ADMIN_EMAIL,
          name: 'Kabya Admin',
          role: 'admin'
        };
        sessionStorage.setItem('user', JSON.stringify(adminUser));
        sessionStorage.setItem('token', 'admin-jwt-token');
        
        setSuccessMessage(true);
        setTimeout(() => navigate('/admin-dashboard'), 1500);
        return;
      }
      
      setError(error.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return { 
    successMessage, 
    handleSubmit, 
    isLoading, 
    error 
  };
};

export default useLogin;