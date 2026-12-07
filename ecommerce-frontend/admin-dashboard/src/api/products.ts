import apiClient from "./client";

export interface ProductImage {
  id: string;
  url: string;
  altText?: string | null;
}

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";
  vendorId: string;
  category?: {
    id: string;
    name: string;
  } | null;
  images?: ProductImage[];
  createdAt: string;
}

export const getPendingProducts = async (): Promise<Product[]> => {
  const { data } = await apiClient.get("/admin/products/pending");
  return data.data;
};

export const approveProduct = async (id: string) => {
  const { data } = await apiClient.patch(
    `/admin/products/${id}/approve`
  );
  return data;
};

export const rejectProduct = async (
  id: string,
  reason: string
) => {
  const { data } = await apiClient.patch(
    `/admin/products/${id}/reject`,
    { reason }
  );
  return data;
};

export const requestProductChanges = async (
  id: string,
  reason: string
) => {
  const { data } = await apiClient.patch(
    `/admin/products/${id}/request-changes`,
    { reason }
  );
  return data;
};
