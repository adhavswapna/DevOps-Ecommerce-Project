-- Create approval enums
CREATE TYPE "ProductStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CHANGES_REQUESTED'
);

CREATE TYPE "ProductReviewAction" AS ENUM (
    'APPROVED',
    'REJECTED',
    'CHANGES_REQUESTED'
);

-- Match Prisma schema
ALTER TABLE "Category"
ALTER COLUMN "updatedAt" DROP DEFAULT;

-- Add approval status to existing products
ALTER TABLE "Product"
ADD COLUMN "status" "ProductStatus" NOT NULL DEFAULT 'PENDING';

-- Preserve all existing products as approved
UPDATE "Product"
SET "status" = 'APPROVED';

-- Create product review history
CREATE TABLE "ProductReview" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" "ProductReviewAction" NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductReview_pkey" PRIMARY KEY ("id")
);

-- Create indexes
CREATE INDEX "Product_vendorId_idx" ON "Product"("vendorId");
CREATE INDEX "Product_status_idx" ON "Product"("status");
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");
CREATE INDEX "ProductImage_productId_idx" ON "ProductImage"("productId");
CREATE INDEX "ProductReview_productId_idx" ON "ProductReview"("productId");
CREATE INDEX "ProductReview_adminId_idx" ON "ProductReview"("adminId");
CREATE INDEX "ProductReview_createdAt_idx" ON "ProductReview"("createdAt");

-- Connect reviews to products
ALTER TABLE "ProductReview"
ADD CONSTRAINT "ProductReview_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
