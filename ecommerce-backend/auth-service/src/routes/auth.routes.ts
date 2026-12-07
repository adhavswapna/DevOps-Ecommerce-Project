import { Router } from "express";

import { AuthController } from "../controllers/auth.controller";
import { FirstAdminController } from "../controllers/first-admin.controller";

import { authMiddleware } from "../middlewares/auth.middleware";
import { requireRole } from "../middlewares/role.middleware";

import { Role } from "../constants/role.enum";

const router = Router();

/* =====================================================
   PUBLIC AUTH ROUTES
===================================================== */

// Login
router.post(
  "/login",
  AuthController.login
);

// First Admin setup status
router.get(
  "/first-admin/status",
  FirstAdminController.getStatus
);

// Register the FIRST Admin.
// Registration is allowed only when:
// 1. No ADMIN account exists.
// 2. The server setup key is configured.
// 3. The supplied setup key is valid.
router.post(
  "/register/first-admin",
  FirstAdminController.register
);

// Customer registration
router.post(
  "/register",
  AuthController.registerUser
);

// Vendor self-registration
//
// Vendor account is created with PENDING status.
// No login token is returned until admin approves
// the vendor application.
router.post(
  "/register/vendor",
  AuthController.registerVendor
);

// Forgot password
router.post(
  "/forgot-password",
  AuthController.forgotPassword
);

// Reset password
router.post(
  "/reset-password",
  AuthController.resetPassword
);

// Google OAuth
router.get(
  "/google",
  AuthController.googleLogin
);

router.get(
  "/google/callback",
  AuthController.googleCallback
);

/* =====================================================
   AUTHENTICATED USER
===================================================== */

// Current logged-in user
router.get(
  "/me",
  authMiddleware,
  AuthController.me
);

/* =====================================================
   ADMIN ONLY
===================================================== */

// Create additional Admin accounts.
// An existing authenticated Admin is required.
router.post(
  "/register/admin",
  authMiddleware,
  requireRole(Role.ADMIN),
  AuthController.registerAdmin
);

export default router;
