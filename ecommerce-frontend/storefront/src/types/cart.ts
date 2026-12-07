export interface CartItem {
  id: string;
  cartId?: string;
  productId: string;
  quantity: number;
  price: number;
  type?: "CART" | "WISHLIST";

  product?: {
    id: string;
    name: string;
    image?: string;
    price?: number;
  };
}

export interface AddToCartPayload {
  productId: string;
  quantity: number;
}
