import { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "crypto";

export const internalServiceMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const expected = process.env.INTERNAL_SERVICE_KEY;
  const supplied = req.header("x-internal-service-key");

  if (!expected) {
    console.error("INTERNAL_SERVICE_KEY is not configured");
    return res.status(500).json({
      success: false,
      message: "Internal authentication is not configured",
    });
  }

  if (!supplied) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);

  if (
    expectedBuffer.length !== suppliedBuffer.length ||
    !timingSafeEqual(expectedBuffer, suppliedBuffer)
  ) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  return next();
};
