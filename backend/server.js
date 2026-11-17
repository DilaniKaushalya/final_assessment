
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./database/database");
const authRoutes = require("./routes/authRoutes");
const scanRoutes = require("./routes/scanRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "Website Accessibility Assessment System API is running!",
  });
});

// Accessibility scan route
app.use("/api/scan", scanRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
