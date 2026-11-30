import API from "../services/api";

export const createProduct = async (
  payload: any
) => {
  const { data } = await API.post(
    "/products",
    payload
  );

  return data;
};

export const getVendorProducts = async () => {
  const { data } = await API.get(
    "/products/vendor"
  );

  return data.data ?? data;
};

/**
 * Delete product
 */
export const deleteProduct = async (
  productId: string
) => {
  const { data } = await API.delete(
    `/products/${productId}`
  );

  return data;
};

/**
 * Upload product image
 */
export const uploadProductImage = async (
  file: File
) => {
  const formData = new FormData();

  formData.append("image", file);

  const { data } = await API.post(
    "/upload/image",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return data;
};

/**
 * Update product
 */
export const updateProduct = async (
  productId: string,
  payload: any
) => {
  const { data } = await API.put(
    `/products/${productId}`,
    payload
  );

  return data;
};
