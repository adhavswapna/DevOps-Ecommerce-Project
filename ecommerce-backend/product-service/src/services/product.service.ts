import {
  ProductStatus,
  ProductReviewAction,
} from "@prisma/client";

import { prisma } from "../db/prisma/prisma";

import {
  publishProductSubmitted,
  publishProductResubmitted,
  publishProductApproved,
  publishProductRejected,
  publishProductChangesRequested,
} from "../kafka/product.producer";

/**
 * =========================================================
 * VENDOR SERVICE URL
 * =========================================================
 */

const VENDOR_SERVICE_URL =
  process.env.VENDOR_SERVICE_URL ||
  "http://localhost:3012/vendors";

/**
 * =========================================================
 * GET APPROVED + ACTIVE VENDOR FOR CURRENT USER
 * =========================================================
 */

async function getCurrentVendor(userId: string) {
  try {
    console.log("🔎 Finding vendor for userId:", userId);

    if (!userId || userId.trim() === "") {
      throw new Error("User ID is required");
    }

    const internalServiceKey = process.env.INTERNAL_SERVICE_KEY;

    if (!internalServiceKey) {
      throw new Error("INTERNAL_SERVICE_KEY is not configured");
    }

    const url =
      `${VENDOR_SERVICE_URL}/user/${encodeURIComponent(userId)}`;

    console.log("➡️ Calling Vendor Service:", url);

    const response = await fetch(url, {
      headers: {
        "x-internal-service-key": internalServiceKey,
      },
    });

    console.log("➡️ Vendor Service status:", response.status);

    const responseText = await response.text();

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("Vendor profile not found for this user");
      }

      throw new Error(
        `Vendor service returned ${response.status}`
      );
    }

    let vendorResponse: any;

    try {
      vendorResponse = JSON.parse(responseText);
    } catch {
      throw new Error("Vendor Service returned invalid JSON");
    }

    if (
      !vendorResponse ||
      vendorResponse.success !== true
    ) {
      throw new Error("Invalid Vendor Service response");
    }

    const vendors = vendorResponse.data;

    if (!Array.isArray(vendors)) {
      throw new Error(
        "Vendor Service returned invalid vendor data"
      );
    }

    const vendor = vendors.find(
      (item: any) =>
        item.status === "APPROVED" &&
        item.isActive === true
    );

    if (!vendor) {
      throw new Error(
        "Approved active vendor profile not found for this user"
      );
    }

    console.log("✅ Selected vendor:", {
      id: vendor.id,
      name: vendor.name,
      email: vendor.email,
      userId: vendor.userId,
      status: vendor.status,
      isActive: vendor.isActive,
    });

    return vendor;
  } catch (error) {
    console.error(
      "❌ Error finding current vendor:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * GET VENDOR USER ID BY VENDOR ID
 * INTERNAL VENDOR SERVICE LOOKUP
 * =========================================================
 */

async function getVendorUserIdByVendorId(
  vendorId: string
): Promise<string> {
  const internalServiceKey = process.env.INTERNAL_SERVICE_KEY;

  if (!internalServiceKey) {
    throw new Error("INTERNAL_SERVICE_KEY is not configured");
  }

  const url =
    `${VENDOR_SERVICE_URL}/internal/${encodeURIComponent(vendorId)}`;

  const response = await fetch(url, {
    headers: {
      "x-internal-service-key": internalServiceKey,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Vendor lookup failed with status ${response.status}`
    );
  }

  const result = await response.json() as any;

  if (
    result?.success !== true ||
    !result?.data?.userId
  ) {
    throw new Error("Vendor lookup did not return a userId");
  }

  return result.data.userId;
}

/**
 * =========================================================
 * LIST PRODUCTS FOR CURRENT VENDOR
 * =========================================================
 *
 * Vendors can see ALL their products:
 *
 * PENDING
 * APPROVED
 * REJECTED
 * CHANGES_REQUESTED
 *
 * This allows vendors to track product review status.
 */

export async function listVendorProducts(userId: string) {
  try {
    console.log("==============================================");
    console.log("🔐 LIST VENDOR PRODUCTS");
    console.log("🔑 JWT userId:", userId);

    const vendor = await getCurrentVendor(userId);

    const vendorId = vendor.id;

    console.log("🔥 Using vendorId:", vendorId);

    const products = await prisma.product.findMany({
      where: {
        vendorId,
      },

      include: {
        images: true,
        category: true,
        reviews: {
          orderBy: {
            createdAt: "desc",
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },
    });

    console.log(
      `✅ Found ${products.length} products for vendor ${vendorId}`
    );

    const invalidProducts = products.filter(
      (product) => product.vendorId !== vendorId
    );

    if (invalidProducts.length > 0) {
      console.error(
        "🚨 SECURITY ERROR: Products from another vendor detected!"
      );

      throw new Error(
        "Product ownership validation failed"
      );
    }

    console.log("==============================================");

    return products;
  } catch (error) {
    console.error(
      "❌ Error listing vendor products:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * CREATE PRODUCT
 * =========================================================
 *
 * Every newly submitted product starts as PENDING.
 *
 * Frontend cannot choose its own approval status.
 */

export async function createProduct(
  data: any,
  userId: string
) {
  try {
    const vendor = await getCurrentVendor(userId);

    /**
     * Never trust vendorId or status from frontend.
     */

    const {
      vendorId: _ignoredVendorId,
      status: _ignoredStatus,
      ...safeData
    } = data;

    const product = await prisma.product.create({
      data: {
        ...safeData,

        vendorId: vendor.id,

        status: ProductStatus.PENDING,
      },

      include: {
        images: true,
        category: true,
        reviews: true,
      },
    });

    console.log("✅ Product submitted for admin approval:", {
      id: product.id,
      vendorId: product.vendorId,
      status: product.status,
    });

    await publishProductSubmitted({
      productId: product.id,
      productName: product.name,
      vendorId: vendor.id,
      userId,
      status: "PENDING",
      occurredAt: new Date().toISOString(),
    });

    return product;
  } catch (error) {
    console.error(
      "❌ Error creating product:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * GET APPROVED PRODUCT BY ID
 * =========================================================
 *
 * This function is used by the public storefront.
 *
 * Customers cannot access pending, rejected,
 * or changes-requested products.
 */

export async function getProductById(productId: string) {
  try {
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        status: ProductStatus.APPROVED,
      },

      include: {
        images: true,
        category: true,
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    return product;
  } catch (error) {
    console.error(
      "❌ Error getting approved product:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * UPDATE PRODUCT
 * =========================================================
 *
 * Vendor can update only their own products.
 *
 * When product details or images change:
 *
 * REJECTED         -> PENDING
 * CHANGES_REQUESTED -> PENDING
 * APPROVED         -> PENDING
 *
 * Stock-only updates do not trigger reapproval.
 *
 * Vendor cannot change product status directly.
 */

export async function updateProduct(
  productId: string,
  data: any,
  userId: string
) {
  try {
    const vendor = await getCurrentVendor(userId);

    const existing = await prisma.product.findUnique({
      where: {
        id: productId,
      },
    });

    if (!existing) {
      throw new Error("Product not found");
    }

    /**
     * Verify product ownership.
     */

    if (existing.vendorId !== vendor.id) {
      throw new Error(
        "You are not authorized to update this product"
      );
    }

    /**
     * Never allow frontend to change vendorId or status.
     */

    const {
      vendorId: _ignoredVendorId,
      status: _ignoredStatus,
      images,
      ...safeData
    } = data;

    /**
     * Determine whether product details changed.
     */

    const detailFields = [
      "name",
      "price",
      "description",
      "priceRange",
      "categoryId",
    ];

    const detailsChanged = detailFields.some(
      (field) =>
        Object.prototype.hasOwnProperty.call(
          safeData,
          field
        )
    );

    const imagesChanged = Array.isArray(images);

    const requiresApproval =
      detailsChanged || imagesChanged;

    /**
     * Prepare update data.
     */

    const updateData: any = {
      ...safeData,
    };

    /**
     * Product detail changes require admin approval again.
     */

    if (requiresApproval) {
      updateData.status = ProductStatus.PENDING;
    }

    /**
     * Update images when supplied.
     */

    if (imagesChanged) {
      updateData.images = {
        deleteMany: {},

        create: images.map((image: any) => ({
          url:
            typeof image === "string"
              ? image
              : image.url,

          altText:
            typeof image === "string"
              ? null
              : image.altText ?? null,
        })),
      };
    }

    const product = await prisma.product.update({
      where: {
        id: productId,
      },

      data: updateData,

      include: {
        images: true,
        category: true,
        reviews: {
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    console.log("✅ Product updated:", {
      id: product.id,
      vendorId: product.vendorId,
      status: product.status,
      requiresApproval,
    });

    if (requiresApproval) {
      await publishProductResubmitted({
        productId: product.id,
        productName: product.name,
        vendorId: vendor.id,
        userId,
        status: "PENDING",
        occurredAt: new Date().toISOString(),
      });
    }

    return product;
  } catch (error) {
    console.error(
      "❌ Error updating product:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * DELETE PRODUCT
 * =========================================================
 */

export async function deleteProduct(
  productId: string,
  userId: string
) {
  try {
    const vendor = await getCurrentVendor(userId);

    const existing = await prisma.product.findUnique({
      where: {
        id: productId,
      },
    });

    if (!existing) {
      throw new Error("Product not found");
    }

    if (existing.vendorId !== vendor.id) {
      throw new Error(
        "You are not authorized to delete this product"
      );
    }

    await prisma.product.delete({
      where: {
        id: productId,
      },
    });

    console.log("✅ Product deleted:", {
      productId,
      vendorId: vendor.id,
    });

    return {
      success: true,
      message: "Product deleted successfully",
    };
  } catch (error) {
    console.error(
      "❌ Error deleting product:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * LIST APPROVED PRODUCTS
 * =========================================================
 *
 * Public storefront listing.
 *
 * Customers can see ONLY APPROVED products.
 */

export async function listProducts(category?: string) {
  try {
    console.log("==============================================");
    console.log("🛍️ LIST APPROVED PRODUCTS");

    console.log(
      "🏷️ Category filter:",
      category || "ALL"
    );

    const products = await prisma.product.findMany({
      where: {
        status: ProductStatus.APPROVED,

        ...(category
          ? {
              category: {
                name: {
                  equals: category,
                  mode: "insensitive",
                },
              },
            }
          : {}),
      },

      include: {
        images: true,
        category: true,
      },

      orderBy: {
        createdAt: "desc",
      },
    });

    console.log(
      `✅ Found ${products.length} approved products`
    );

    console.log("==============================================");

    return products;
  } catch (error) {
    console.error(
      "❌ Error listing products:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * CHECK PRODUCT STOCK
 * =========================================================
 *
 * Stock is returned only for approved products.
 */

export async function checkStock(productId: string) {
  try {
    console.log(
      "🔎 Checking stock for product:",
      productId
    );

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        status: ProductStatus.APPROVED,
      },

      select: {
        id: true,
        stock: true,
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    console.log("✅ Product stock:", {
      productId: product.id,
      stock: product.stock,
    });

    return product.stock;
  } catch (error) {
    console.error(
      "❌ Error checking product stock:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * ADMIN: LIST PENDING PRODUCTS
 * =========================================================
 *
 * Admin dashboard uses this function to see
 * products waiting for review.
 */

export async function listPendingProducts() {
  try {
    const products = await prisma.product.findMany({
      where: {
        status: ProductStatus.PENDING,
      },

      include: {
        images: true,
        category: true,
        reviews: {
          orderBy: {
            createdAt: "desc",
          },
        },
      },

      orderBy: {
        createdAt: "asc",
      },
    });

    console.log(
      `📋 Admin pending products: ${products.length}`
    );

    return products;
  } catch (error) {
    console.error(
      "❌ Error listing pending products:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * ADMIN: APPROVE / REJECT / REQUEST CHANGES
 * =========================================================
 *
 * Actions:
 *
 * APPROVED
 * REJECTED
 * CHANGES_REQUESTED
 *
 * Every decision is saved in ProductReview.
 */

export async function reviewProduct(
  productId: string,
  adminId: string,
  action: ProductReviewAction,
  reason?: string
) {
  try {
    if (!adminId) {
      throw new Error("Admin ID is required");
    }

    if (!productId) {
      throw new Error("Product ID is required");
    }

    const validActions = [
      ProductReviewAction.APPROVED,
      ProductReviewAction.REJECTED,
      ProductReviewAction.CHANGES_REQUESTED,
    ];

    if (!validActions.includes(action)) {
      throw new Error("Invalid product review action");
    }

    /**
     * Rejection and change requests require a reason.
     */

    if (
      (
        action === ProductReviewAction.REJECTED ||
        action === ProductReviewAction.CHANGES_REQUESTED
      ) &&
      (!reason || reason.trim() === "")
    ) {
      throw new Error(
        "A reason is required for rejection or requesting changes"
      );
    }

    /**
     * Only pending products can be reviewed.
     */

    const existing = await prisma.product.findUnique({
      where: {
        id: productId,
      },
    });

    if (!existing) {
      throw new Error("Product not found");
    }

    if (existing.status !== ProductStatus.PENDING) {
      throw new Error(
        "Only pending products can be reviewed"
      );
    }

    /**
     * Convert admin action to product status.
     */

    let newStatus: ProductStatus;

    switch (action) {
      case ProductReviewAction.APPROVED:
        newStatus = ProductStatus.APPROVED;
        break;

      case ProductReviewAction.REJECTED:
        newStatus = ProductStatus.REJECTED;
        break;

      case ProductReviewAction.CHANGES_REQUESTED:
        newStatus = ProductStatus.CHANGES_REQUESTED;
        break;

      default:
        throw new Error("Invalid product review action");
    }

    /**
     * Update product and save review history together.
     */

    const result = await prisma.$transaction(
      async (transaction) => {
        const updatedProduct =
          await transaction.product.update({
            where: {
              id: productId,
            },

            data: {
              status: newStatus,
            },

            include: {
              images: true,
              category: true,
            },
          });

        const review =
          await transaction.productReview.create({
            data: {
              productId,
              adminId,
              action,
              reason: reason?.trim() || null,
            },
          });

        return {
          product: updatedProduct,
          review,
        };
      }
    );

    console.log("✅ Admin product review completed:", {
      productId,
      adminId,
      action,
      newStatus,
    });

    // Notification publishing must not undo a saved review.
    try {
      const userId = await getVendorUserIdByVendorId(
        existing.vendorId
      );

      const eventBase = {
        productId: result.product.id,
        productName: result.product.name,
        vendorId: existing.vendorId,
        userId,
        occurredAt: new Date().toISOString(),
      };

      switch (action) {
        case ProductReviewAction.APPROVED:
          await publishProductApproved({
            ...eventBase,
            status: "APPROVED",
            adminId,
          });
          break;

        case ProductReviewAction.REJECTED:
          await publishProductRejected({
            ...eventBase,
            status: "REJECTED",
            adminId,
            reason: reason!.trim(),
          });
          break;

        case ProductReviewAction.CHANGES_REQUESTED:
          await publishProductChangesRequested({
            ...eventBase,
            status: "CHANGES_REQUESTED",
            adminId,
            reason: reason!.trim(),
          });
          break;
      }
    } catch (notificationError) {
      console.error(
        "❌ Product review saved, but vendor notification event failed:",
        notificationError
      );
    }

    return result;
  } catch (error) {
    console.error(
      "❌ Error reviewing product:",
      error
    );

    throw error;
  }
}
