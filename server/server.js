import { fileURLToPath } from 'url';
import { dirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import { connectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import { Server } from "socket.io";
import bodyParser from "body-parser";

// Debug: Check if environment variables are loaded
console.log("Environment check:");
console.log("PORT:", process.env.PORT);
console.log("JWT_SECRET:", process.env.JWT_SECRET ? "Loaded" : "Not loaded");
console.log("MONGODB_URI:", process.env.MONGODB_URI ? "Loaded" : "Not loaded");
console.log("Current working directory:", process.cwd());
console.log("Server file directory:", __dirname);

const app = express();
const server = http.createServer(app)
//const cors = require("cors");
export const io = new Server(server, {
  cors: { origin: "*" },
});

export const userSocketMap = {};

io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;
  console.log("User Connected:", userId);

  if (userId) userSocketMap[userId] = socket.id;

  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("disconnect", () => {
    console.log("User Disconnected:", userId);
    delete userSocketMap[userId];

    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
})
// Middleware
app.use(express.json({ limit: "4mb" }));
app.use(cors({
  origin: ["http://localhost:5173", "http://127.0.0.1:5173"], // Add your frontend URL
  credentials: true
}));

// Test route
app.get("/", (req, res) => {
  res.send("Chat App Backend is running");
});

// API Routes
app.use("/api/status", (req, res) => res.json({ status: "Server is live" }));
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

// Test endpoint to check server status (no auth required)
app.get("/api/test", (req, res) => {
  res.json({
    message: "Server is running!",
    timestamp: new Date().toISOString(),
    env: {
      PORT: process.env.PORT,
      JWT_SECRET: process.env.JWT_SECRET ? "Loaded" : "Not loaded",
      MONGODB_URI: process.env.MONGODB_URI ? "Loaded" : "Not loaded"
    }
  });
});

// Simple endpoint to check connection (no auth required)
app.get("/api/ping", (req, res) => {
  res.json({ success: true, message: "Pong!" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

export default server;
