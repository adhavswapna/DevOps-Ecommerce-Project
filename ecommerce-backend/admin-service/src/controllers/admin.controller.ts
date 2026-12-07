import { Request, Response } from "express";
import { produceMessage } from "../kafka/kafka-producer";
import { ADMIN_TOPICS, UserBannedEvent, SystemAlertEvent } from "../kafka/events/admin-events";

/**
 * Create admin
 * Example: POST /admin
 * Body: { userId: string }
 */
export async function createAdmin(req: Request, res: Response) {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: "userId is required" });
  }

  // Example Kafka event for admin creation
  const event: SystemAlertEvent = {
    alertId: userId,
    message: `Admin created with ID: ${userId}`,
    severity: "low",
    createdAt: new Date().toISOString(),
  };

  await produceMessage(ADMIN_TOPICS.SYSTEM_ALERT, event);

  res.json({ message: "Admin created and Kafka event sent ✅", event });
}

/**
 * Health check endpoint
 * Example: GET /admin/health
 */
export function adminHealth(req: Request, res: Response) {
  res.json({ status: "Admin service is healthy ✅" });
}

/**
 * Optional: Ban user endpoint
 * Example: POST /admin/user/ban
 * Body: { userId: string, reason?: string }
 */
export async function banUser(req: Request, res: Response) {
  const { userId, reason } = req.body;

  if (!userId) return res.status(400).json({ error: "userId is required" });

  const event: UserBannedEvent = {
    userId,
    bannedAt: new Date().toISOString(),
    reason,
  };

  await produceMessage(ADMIN_TOPICS.USER_BANNED, event);

  res.json({ message: "User banned event sent ✅", event });
}


// ==========================================
// PRODUCT APPROVAL WORKFLOW PROXY
// ==========================================

const PRODUCT_SERVICE_URL =
  process.env.PRODUCT_SERVICE_URL ||
  "http://localhost:3003/products";

async function proxyProductRequest(
  req: Request,
  res: Response,
  path: string,
  method: "GET" | "PATCH"
) {
  try {
    const authorization = req.header("Authorization");

    const headers: Record<string, string> = {};

    if (authorization) {
      headers.Authorization = authorization;
    }

    const options: RequestInit = {
      method,
      headers,
    };

    if (method === "PATCH") {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(req.body ?? {});
    }

    const upstreamResponse = await fetch(
      `${PRODUCT_SERVICE_URL.replace(/\/+$/, "")}${path}`,
      options
    );

    const responseText = await upstreamResponse.text();

    let responseData: unknown = responseText;

    try {
      responseData = responseText
        ? JSON.parse(responseText)
        : {};
    } catch {
      // Keep the original response text if it is not JSON.
    }

    return res.status(upstreamResponse.status).send(responseData);
  } catch (error) {
    console.error("Product Service proxy error:", error);

    return res.status(502).json({
      success: false,
      message: "Unable to communicate with Product Service",
    });
  }
}

function getProductId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? (id[0] ?? "") : id;
}

// GET /admin/products/pending
export async function getPendingProducts(
  req: Request,
  res: Response
) {
  return proxyProductRequest(
    req,
    res,
    "/admin/pending",
    "GET"
  );
}

// PATCH /admin/products/:id/approve
export async function approveProduct(
  req: Request,
  res: Response
) {
  return proxyProductRequest(
    req,
    res,
    `/admin/${encodeURIComponent(getProductId(req))}/approve`,
    "PATCH"
  );
}

// PATCH /admin/products/:id/reject
export async function rejectProduct(
  req: Request,
  res: Response
) {
  return proxyProductRequest(
    req,
    res,
    `/admin/${encodeURIComponent(getProductId(req))}/reject`,
    "PATCH"
  );
}

// PATCH /admin/products/:id/request-changes
export async function requestProductChanges(
  req: Request,
  res: Response
) {
  return proxyProductRequest(
    req,
    res,
    `/admin/${encodeURIComponent(getProductId(req))}/request-changes`,
    "PATCH"
  );
}
