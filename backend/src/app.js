import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import routes from "./routes/index.js";

const app = express();

// Standard Security & Body Parsing Middlewares
app.use(helmet());
app.use(cors({
  origin: function (origin, callback) {
    if (
      !origin ||
      /^http:\/\/localhost(:\d+)?$/.test(origin) ||
      /\.vercel\.app$/.test(origin) ||
      process.env.CLIENT_URL === origin
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Not allowed by CORS: ${origin}`), false);
  },
  credentials: true
}));
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health Check Endpoint
app.get("/api/health", (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const states = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  res.status(readyState === 1 ? 200 : 503).json({
    success: readyState === 1,
    status: readyState === 1 ? "ok" : "degraded",
    database: states[readyState] || "unknown",
    timestamp: new Date().toISOString()
  });
});

// Routing Setup
app.use("/api", routes);

// 404 Handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Resource not found - ${req.originalUrl}`
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate record already exists",
      errors: []
    });
  }
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || "identifier"}`,
      errors: []
    });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: Object.values(err.errors || {}).map((e) => ({ field: e.path, message: e.message }))
    });
  }
  const statusCode = err.statusCode || err.status || (err.message?.startsWith("Not allowed by CORS") ? 403 : 500);
  console.error(`[Error]: ${err.message}`, err.stack);
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    errors: process.env.NODE_ENV === "development" ? [err.stack] : []
  });
});

export default app;
