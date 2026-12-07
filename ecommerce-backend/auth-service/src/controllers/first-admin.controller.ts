import { Request, Response } from "express";

import { registerSchema } from "../validators/auth.validator";

import {
  FirstAdminService,
  FirstAdminSetupCompleteError,
  InvalidSetupKeyError,
  SetupKeyNotConfiguredError,
} from "../services/first-admin.service";

export class FirstAdminController {
  static getStatus = async (
    _req: Request,
    res: Response
  ) => {
    try {
      const status = await FirstAdminService.getSetupStatus();

      return res.status(200).json({
        success: true,
        ...status,
      });
    } catch (error) {
      console.error("First Admin status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to check Admin setup.",
      });
    }
  };

  static register = async (
    req: Request,
    res: Response
  ) => {
    try {
      const parsed = registerSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message:
            parsed.error.issues[0]?.message ||
            "Invalid registration data.",
        });
      }

      const setupKey = req.body?.setupKey;

      if (
        typeof setupKey !== "string" ||
        setupKey.trim().length < 32 ||
        setupKey.length > 512
      ) {
        return res.status(400).json({
          success: false,
          message: "A valid initial setup key is required.",
        });
      }

      const admin = await FirstAdminService.registerFirstAdmin({
        ...parsed.data,
        setupKey,
      });

      return res.status(201).json({
        success: true,
        message: "First Admin registered successfully. Please log in.",
        user: admin,
      });
    } catch (error: any) {
      console.error("First Admin registration error:", error);

      if (error instanceof FirstAdminSetupCompleteError) {
        return res.status(409).json({
          success: false,
          message: error.message,
        });
      }

      if (error instanceof InvalidSetupKeyError) {
        return res.status(403).json({
          success: false,
          message: error.message,
        });
      }

      if (error instanceof SetupKeyNotConfiguredError) {
        return res.status(503).json({
          success: false,
          message: error.message,
        });
      }

      if (
        error.message ===
        "An account with this email already exists."
      ) {
        return res.status(409).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: "First Admin registration failed.",
      });
    }
  };
}
