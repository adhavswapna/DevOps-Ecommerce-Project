import { Router } from "express";

import {
  getAllProducts,
  getVendorProducts,
  getProduct,
  addProduct,
  editProduct,
  removeProduct,
  getStock,
  getPendingProducts,
  approveProduct,
  rejectProduct,
  requestProductChanges,
} from "../controllers/product.controller";

import { authMiddleware } from "../middlewares/auth.middleware";
import { requireRole } from "../middlewares/role.middleware";

const router = Router();

/* =========================================
   HEALTH CHECK
========================================= */

router.get("/health", (_req, res) => {
  res.status(200).json({
    status: "product-service running",
  });
});

/* =========================================
   ADMIN PRODUCT APPROVAL ROUTES

   Only ADMIN can access these endpoints.
   Keep these before /:id routes.
========================================= */

// GET /products/admin/pending
router.get(
  "/admin/pending",
  authMiddleware,
  requireRole("ADMIN"),
  getPendingProducts
);

// PATCH /products/admin/:id/approve
router.patch(
  "/admin/:id/approve",
  authMiddleware,
  requireRole("ADMIN"),
  approveProduct
);

// PATCH /products/admin/:id/reject
router.patch(
  "/admin/:id/reject",
  authMiddleware,
  requireRole("ADMIN"),
  rejectProduct
);

// PATCH /products/admin/:id/request-changes
router.patch(
  "/admin/:id/request-changes",
  authMiddleware,
  requireRole("ADMIN"),
  requestProductChanges
);

/* =========================================
   VENDOR PRODUCTS
========================================= */

// GET /products/vendor
router.get(
  "/vendor",
  authMiddleware,
  getVendorProducts
);

/* =========================================
   PUBLIC PRODUCT ROUTES
========================================= */

// GET /products
router.get(
  "/",
  getAllProducts
);

// GET /products/:id/stock
router.get(
  "/:id/stock",
  getStock
);

// GET /products/:id
router.get(
  "/:id",
  getProduct
);

/* =========================================
   CREATE PRODUCT
========================================= */

// POST /products
router.post(
  "/",
  authMiddleware,
  addProduct
);

/* =========================================
   UPDATE PRODUCT
========================================= */

// PUT /products/:id
router.put(
  "/:id",
  authMiddleware,
  editProduct
);

/* =========================================
   DELETE PRODUCT
========================================= */

// DELETE /products/:id
router.delete(
  "/:id",
  authMiddleware,
  removeProduct
);

export default router;
