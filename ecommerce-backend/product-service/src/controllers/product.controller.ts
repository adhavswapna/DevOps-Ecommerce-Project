import { Request, Response } from "express";

import {
  listProducts,
  listVendorProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  checkStock,
  listPendingProducts,
  reviewProduct,
} from "../services/product.service";

import {
  ProductReviewAction,
} from "@prisma/client";

import {
  AuthenticatedRequest,
} from "../middlewares/auth.middleware";


/* =====================================================
   GET ALL APPROVED PRODUCTS
===================================================== */

export async function getAllProducts(
  req: Request,
  res: Response
) {
  try {
    const category =
      typeof req.query.category === "string"
        ? req.query.category.trim()
        : undefined;

    console.log("🛍️ GET APPROVED PRODUCTS");
    console.log("🏷️ Category:", category || "ALL");

    const products = await listProducts(category);

    return res.status(200).json(products);

  } catch (error) {
    console.error("❌ getAllProducts error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
}


/* =====================================================
   GET CURRENT VENDOR PRODUCTS
===================================================== */

export async function getVendorProducts(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID missing from token",
      });
    }

    const products = await listVendorProducts(userId);

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });

  } catch (error: any) {
    console.error("❌ getVendorProducts error:", error);

    if (
      error.message?.includes("Approved active vendor") ||
      error.message?.includes("Vendor profile not found")
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message || "Failed to fetch vendor products",
    });
  }
}


/* =====================================================
   GET APPROVED PRODUCT BY ID
===================================================== */

export async function getProduct(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const product = await getProductById(id);

    return res.status(200).json({
      success: true,
      data: product,
    });

  } catch (error: any) {
    console.error("❌ getProduct error:", error);

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch product",
    });
  }
}


/* =====================================================
   CREATE PRODUCT
===================================================== */

export async function addProduct(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID missing from token",
      });
    }

    const {
      name,
      price,
      description,
      stock,
      priceRange,
      categoryId,
      images,
    } = req.body;

    if (
      !name ||
      typeof name !== "string" ||
      name.trim() === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Product name is required",
      });
    }

    if (
      price === undefined ||
      price === null ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid price is required",
      });
    }

    if (
      stock === undefined ||
      stock === null ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid stock is required",
      });
    }

    const productData: any = {
      name: name.trim(),
      price: Number(price),
      description: description ?? null,
      stock: Number(stock),
    };

    if (
      categoryId !== undefined &&
      categoryId !== null &&
      categoryId !== ""
    ) {
      productData.categoryId = categoryId;
    }

    if (priceRange !== undefined) {
      productData.priceRange = priceRange;
    }

    if (images !== undefined) {
      if (!Array.isArray(images)) {
        return res.status(400).json({
          success: false,
          message: "Invalid images format",
        });
      }

      productData.images = {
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

    /**
     * Product Service determines vendorId
     * from authenticated userId.
     *
     * Product status is always PENDING.
     */

    const product = await createProduct(
      productData,
      userId
    );

    return res.status(201).json({
      success: true,
      message: "Product submitted for admin approval",
      data: product,
    });

  } catch (error: any) {
    console.error("❌ addProduct error:", error);

    if (
      error.message?.includes("Approved active vendor") ||
      error.message?.includes("Vendor profile not found")
    ) {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message || "Failed to create product",
    });
  }
}


/* =====================================================
   UPDATE PRODUCT
===================================================== */

export async function editProduct(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID missing from token",
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const {
      name,
      price,
      description,
      stock,
      priceRange,
      categoryId,
      images,
    } = req.body;

    const updateData: any = {};

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim() === ""
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product name",
        });
      }

      updateData.name = name.trim();
    }

    if (price !== undefined) {
      const numericPrice = Number(price);

      if (
        !Number.isFinite(numericPrice) ||
        numericPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid price",
        });
      }

      updateData.price = numericPrice;
    }

    if (description !== undefined) {
      updateData.description = description;
    }

    if (stock !== undefined) {
      const numericStock = Number(stock);

      if (
        !Number.isInteger(numericStock) ||
        numericStock < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid stock",
        });
      }

      updateData.stock = numericStock;
    }

    if (priceRange !== undefined) {
      updateData.priceRange = priceRange;
    }

    if (categoryId !== undefined) {
      updateData.categoryId = categoryId || null;
    }

    if (images !== undefined) {
      if (!Array.isArray(images)) {
        return res.status(400).json({
          success: false,
          message: "Invalid images format",
        });
      }

      updateData.images = images.map((image: any) => ({
        url:
          typeof image === "string"
            ? image
            : image.url,
        altText:
          typeof image === "string"
            ? null
            : image.altText ?? null,
      }));
    }

    const updated = await updateProduct(
      id,
      updateData,
      userId
    );

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: updated,
    });

  } catch (error: any) {
    console.error("❌ editProduct error:", error);

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (error.message?.includes("not authorized")) {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message || "Failed to update product",
    });
  }
}


/* =====================================================
   DELETE PRODUCT
===================================================== */

export async function removeProduct(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User ID missing from token",
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const deleted = await deleteProduct(
      id,
      userId
    );

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: deleted,
    });

  } catch (error: any) {
    console.error("❌ removeProduct error:", error);

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (error.message?.includes("not authorized")) {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message || "Failed to delete product",
    });
  }
}


/* =====================================================
   CHECK PRODUCT STOCK
===================================================== */

export async function getStock(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const stock = await checkStock(id);

    return res.status(200).json({
      success: true,
      productId: id,
      stock,
    });

  } catch (error: any) {
    console.error("❌ getStock error:", error);

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message || "Failed to check stock",
    });
  }
}


/* =====================================================
   ADMIN: GET PENDING PRODUCTS
===================================================== */

export async function getPendingProducts(
  _req: AuthenticatedRequest,
  res: Response
) {
  try {
    const products = await listPendingProducts();

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });

  } catch (error: any) {
    console.error(
      "❌ getPendingProducts error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch pending products",
    });
  }
}


/* =====================================================
   ADMIN: APPROVE PRODUCT
===================================================== */

export async function approveProduct(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const productId = String(req.params.id);
    const adminId = req.user?.userId;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Admin ID missing from token",
      });
    }

    const result = await reviewProduct(
      productId,
      adminId,
      ProductReviewAction.APPROVED
    );

    return res.status(200).json({
      success: true,
      message: "Product approved successfully",
      data: result,
    });

  } catch (error: any) {
    console.error("❌ approveProduct error:", error);

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (
      error.message?.includes("Only pending products")
    ) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to approve product",
    });
  }
}


/* =====================================================
   ADMIN: REJECT PRODUCT
===================================================== */

export async function rejectProduct(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const productId = String(req.params.id);
    const adminId = req.user?.userId;
    const { reason } = req.body;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Admin ID missing from token",
      });
    }

    if (
      typeof reason !== "string" ||
      reason.trim() === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required",
      });
    }

    const result = await reviewProduct(
      productId,
      adminId,
      ProductReviewAction.REJECTED,
      reason
    );

    return res.status(200).json({
      success: true,
      message: "Product rejected",
      data: result,
    });

  } catch (error: any) {
    console.error("❌ rejectProduct error:", error);

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (
      error.message?.includes("Only pending products")
    ) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to reject product",
    });
  }
}


/* =====================================================
   ADMIN: REQUEST PRODUCT CHANGES
===================================================== */

export async function requestProductChanges(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const productId = String(req.params.id);
    const adminId = req.user?.userId;
    const { reason } = req.body;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Admin ID missing from token",
      });
    }

    if (
      typeof reason !== "string" ||
      reason.trim() === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Please explain which changes are required",
      });
    }

    const result = await reviewProduct(
      productId,
      adminId,
      ProductReviewAction.CHANGES_REQUESTED,
      reason
    );

    return res.status(200).json({
      success: true,
      message: "Changes requested successfully",
      data: result,
    });

  } catch (error: any) {
    console.error(
      "❌ requestProductChanges error:",
      error
    );

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (
      error.message?.includes("Only pending products")
    ) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message || "Failed to request product changes",
    });
  }
}
