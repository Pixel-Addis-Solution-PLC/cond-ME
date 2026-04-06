import express from "express";
import cors from "cors";
import projectRoutes from "./routes/projectRoutes";
import logframeRoutes from "./routes/logframeRoutes";
import indicatorRoutes from "./routes/indicatorRoutes";
import userRoutes from "./routes/userRoutes";
import roleRoutes from "./routes/roleRoutes";
import permissionRoutes from "./routes/permissionRoutes";
import systemListRoutes from "./routes/systemListRoutes";
import formRoutes from "./routes/formRoutes";

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/projects", projectRoutes);
app.use("/api/logframe", logframeRoutes);
app.use("/api/indicators", indicatorRoutes);
app.use("/api/users", userRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/system-lists", systemListRoutes);
app.use("/api/forms", formRoutes);

// Healthy check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

export default app;
