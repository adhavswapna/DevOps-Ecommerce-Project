import { Router } from "express";

import { VendorController } from "../controllers/vendor-controller";

import { authMiddleware } from "../middlewares/auth.middleware";
import { requireRole } from "../middlewares/role.middleware";
import { internalServiceMiddleware } from "../middlewares/internal-service.middleware";

const router = Router();

// =====================================================
// CREATE VENDOR PROFILE
// Admin-only backward compatibility endpoint.
// Normal vendor registration happens through Auth Service
// and Kafka.
// =====================================================

router.post(
  "/create",
  authMiddleware,
  requireRole("ADMIN"),
  VendorController.createVendor
);

// =====================================================
// GET ALL VENDORS
// ADMIN ONLY
// =====================================================

router.get(
  "/",
  authMiddleware,
  requireRole("ADMIN"),
  VendorController.getVendors
);

// =====================================================
// GET VENDOR BY USER ID
// INTERNAL SERVICE ONLY
// =====================================================

router.get(
  "/user/:userId",
  internalServiceMiddleware,
  VendorController.getVendorByUserId
);

// =====================================================
// INTERNAL SERVICE: GET VENDOR BY VENDOR ID
// =====================================================

router.get(
  "/internal/:id",
  internalServiceMiddleware,
  VendorController.getVendorById
);

// =====================================================
// APPROVE VENDOR
// ADMIN ONLY
// =====================================================

router.post(
  "/:id/approve",
  authMiddleware,
  requireRole("ADMIN"),
  VendorController.approveVendor
);

// =====================================================
// REJECT VENDOR
// ADMIN ONLY
// =====================================================

router.post(
  "/:id/reject",
  authMiddleware,
  requireRole("ADMIN"),
  VendorController.rejectVendor
);

// =====================================================
// UPDATE VENDOR STATUS
// ADMIN ONLY
// =====================================================

router.put(
  "/status/:id",
  authMiddleware,
  requireRole("ADMIN"),
  VendorController.updateStatus
);

// =====================================================
// GET VENDOR BY VENDOR ID
// ADMIN ONLY
// =====================================================

router.get(
  "/:id",
  authMiddleware,
  requireRole("ADMIN"),
  VendorController.getVendorById
);

export default router;
