import * as dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import projectRoutes from "./routes/projectRoutes";
import logframeRoutes from "./routes/logframeRoutes";
import indicatorRoutes from "./routes/indicatorRoutes";
import userRoutes from "./routes/userRoutes";
import roleRoutes from "./routes/roleRoutes";
import permissionRoutes from "./routes/permissionRoutes";
import systemListRoutes from "./routes/systemListRoutes";
import formRoutes from "./routes/formRoutes";
import reportRoutes from "./routes/reportRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import attachmentRoutes from "./routes/attachmentRoutes";
import attendanceRoutes from "./routes/attendanceRoutes";
import path from "path";

const app = express();

// CORS: env ALLOWED_ORIGINS=comma-separated list. Defaults cover common Vite dev ports (5173/5174, etc.).
const defaultDevOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
];
const allowedOrigins =
  process.env.ALLOWED_ORIGINS?.split(",")
    .map((o) => o.trim())
    .filter(Boolean) || defaultDevOrigins;
console.log("CORS Allowed Origins:", allowedOrigins);
console.log("Environment ALLOWED_ORIGINS:", process.env.ALLOWED_ORIGINS);

const localhostDevOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const corsOptions = {
  origin: function (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) {
    console.log("CORS Request from origin:", origin);
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      console.log("Origin allowed:", origin);
      callback(null, true);
      return;
    }

    // In development, allow any localhost / 127.0.0.1 port (Vite may pick 5175, 5176, …)
    if (process.env.NODE_ENV !== "production" && localhostDevOrigin.test(origin)) {
      console.log("Origin allowed (dev localhost):", origin);
      callback(null, true);
      return;
    }

    console.log("Origin blocked:", origin);
    callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id'],
  preflightContinue: false,
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));

app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/logframe", logframeRoutes);
app.use("/api/indicators", indicatorRoutes);
app.use("/api/users", userRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/system-lists", systemListRoutes);
app.use("/api/forms", formRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/attachments", attachmentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Healthy check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

export default app;
