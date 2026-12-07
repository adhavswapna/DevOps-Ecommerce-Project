import express from "express";
import cors from "cors";
import adminRoutes from "./routes/admin.routes";

const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:5174",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/admin", adminRoutes);

const PORT = process.env.SERVICE_PORT || 3002;

app.listen(PORT, () => {
  console.log(`🚀 Admin service running on port ${PORT}`);
});
