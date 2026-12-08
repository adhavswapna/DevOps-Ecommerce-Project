// src/app.ts
import express from "express";
import cors from "cors";
import inventoryRoutes from "./routes/inventory.routes";

const app = express();

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:5173",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Authorization",
      "Content-Type",
      "Accept",
      "Origin",
      "X-Requested-With",
    ],
  })
);

app.use(express.json());

app.use("/inventory", inventoryRoutes);

app.get("/health", (_, res) => {
  res.json({ status: "Inventory service running" });
});

export default app;

