// server.js
const express = require("express");
const axios = require("axios");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

// Get Python chatbot URL from environment variable
// Defaults to localhost for development
// Note: Using port 5001 to avoid conflict with macOS AirPlay Receiver on port 5000
const CHATBOT_API_URL = process.env.CHATBOT_API_URL || "http://localhost:5001/chat";

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Backend server is running" });
});

// Endpoint to send requests to the Python chatbot API
app.post("/chat", async (req, res) => {
  try {
    const { user_id, user_input } = req.body;
    
    if (!user_input || !user_input.trim()) {
      return res.status(400).json({ error: "user_input is required" });
    }
    
    const response = await axios.post(CHATBOT_API_URL, { 
      user_id: user_id || "anonymous", 
      user_input: user_input.trim() 
    }, {
      timeout: 30000, // 30 second timeout
    });
    
    res.json(response.data);
  } catch (error) {
    console.error("Error calling chatbot API:", error.message);
    
    if (error.code === 'ECONNREFUSED') {
      res.status(503).json({ 
        error: "Chatbot service unavailable",
        message: "Cannot connect to Python chatbot server. Please ensure it's running."
      });
    } else if (error.code === 'ECONNABORTED') {
      res.status(504).json({ 
        error: "Request timeout",
        message: "The chatbot took too long to respond. Please try again."
      });
    } else if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      res.status(error.response.status).json({ 
        error: "Chatbot API error",
        message: error.response.data || "Error from chatbot service"
      });
    } else {
      res.status(500).json({ 
        error: "Internal server error",
        message: "An unexpected error occurred"
      });
    }
  }
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Node.js server is running on http://localhost:${PORT}`);
});
