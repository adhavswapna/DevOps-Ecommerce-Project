import { Router } from "express";

import {
  createAdmin,
  adminHealth,
  banUser,
  getPendingProducts,
  approveProduct,
  rejectProduct,
  requestProductChanges,
} from "../controllers/admin.controller";

const router = Router();

// Existing admin endpoints
router.post("/", createAdmin);
router.get("/health", adminHealth);
router.post("/user/ban", banUser);

// Product approval workflow
router.get("/products/pending", getPendingProducts);

router.patch("/products/:id/approve", approveProduct);

router.patch("/products/:id/reject", rejectProduct);

router.patch(
  "/products/:id/request-changes",
  requestProductChanges
);

export default router;
