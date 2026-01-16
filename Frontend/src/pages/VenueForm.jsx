import React, { useState } from 'react';
import axios from 'axios';

const VenueForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    capacity: '',
    image: null
  });
  const [preview, setPreview] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setFormData({ ...formData, image: file });
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    const data = new FormData();
    data.append('name', formData.name);
    data.append('location', formData.location);
    data.append('capacity', formData.capacity);
    data.append('image', formData.image);

    try {
      await axios.post('/api/venues', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      alert('Venue added successfully!');
      // Reset form
      setFormData({
        name: '',
        location: '',
        capacity: '',
        image: null
      });
      setPreview('');
    } catch (err) {
      console.error(err);
      alert('Error adding venue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6">Add New Venue</h2>
      
      <div className="mb-4">
        <label className="block mb-2">Venue Name</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          required
        />
      </div>

      <div className="mb-4">
        <label className="block mb-2">Location</label>
        <input
          type="text"
          name="location"
          value={formData.location}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          required
        />
      </div>

      <div className="mb-4">
        <label className="block mb-2">Capacity</label>
        <input
          type="number"
          name="capacity"
          value={formData.capacity}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          required
        />
      </div>

      <div className="mb-4">
        <label className="block mb-2">Venue Image</label>
        <input
          type="file"
          name="image"
          onChange={handleImageChange}
          accept="image/*"
          className="w-full p-2 border rounded"
          required
        />
        {preview && (
          <div className="mt-2">
            <img src={preview} alt="Preview" className="h-32 object-cover rounded" />
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full bg-blue-600 text-white py-2 rounded ${isLoading ? 'opacity-50' : 'hover:bg-blue-700'}`}
      >
        {isLoading ? 'Uploading...' : 'Add Venue'}
      </button>
    </form>
  );
};

export default VenueForm;