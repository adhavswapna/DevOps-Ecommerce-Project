import { cartApi } from "./apiClient";

export interface AddToCartPayload {
  productId: string;
  quantity: number;
  price: number;
}

export interface UpdateCartPayload {
  quantity: number;
}

export interface WishlistPayload {
  productId: string;
  quantity?: number;
  price: number;
}

// GET CART
export const getCart = async () => {
  const res = await cartApi.get("");
  return res.data;
};

// ADD TO CART
export const addToCart = async (payload: AddToCartPayload) => {
  const res = await cartApi.post("/add", payload);
  return res.data;
};

// UPDATE CART ITEM
export const updateCartItem = async (
  id: string,
  payload: UpdateCartPayload
) => {
  const res = await cartApi.put(`/update/${id}`, payload);
  return res.data;
};

// REMOVE CART ITEM
export const removeCartItem = async (id: string) => {
  const res = await cartApi.delete(`/remove/${id}`);
  return res.data;
};

// CLEAR CART
export const clearCart = async () => {
  const res = await cartApi.delete("/clear");
  return res.data;
};

// GET WISHLIST
export const getWishlist = async () => {
  const res = await cartApi.get("/wishlist");
  return res.data;
};

// ADD TO WISHLIST
export const addToWishlist = async (payload: WishlistPayload) => {
  const res = await cartApi.post("/wishlist/add", payload);
  return res.data;
};

// REMOVE WISHLIST ITEM
export const removeWishlistItem = async (id: string) => {
  const res = await cartApi.delete(`/wishlist/remove/${id}`);
  return res.data;
};

// CLEAR WISHLIST
export const clearWishlist = async () => {
  const res = await cartApi.delete("/wishlist/clear");
  return res.data;
};

// MOVE CART TO WISHLIST
export const moveToWishlist = async (id: string) => {
  const res = await cartApi.put(`/move-to-wishlist/${id}`);
  return res.data;
};

// MOVE WISHLIST TO CART
export const moveToCart = async (id: string) => {
  const res = await cartApi.put(`/wishlist/move-to-cart/${id}`);
  return res.data;
};
