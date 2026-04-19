const mongoose = require('mongoose');
const dns = require('dns');
require('dotenv').config({ quiet: true });


dns.setServers(['8.8.8.8', '8.8.4.4']);

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000,
        });
        console.log("MongoDB connected successfully");
    }
    catch (err) {
        console.error("MongoDB connection error:", err.message);
        console.error("Server will start without MongoDB. Some features may not work.");
        
    }
};

module.exports = connectDB;
