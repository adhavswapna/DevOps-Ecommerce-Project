export interface WishlistItem {
  id: string;
  cartId?: string;
  productId: string;
  quantity?: number;
  price?: number;
  type?: "WISHLIST";

  name?: string;
  image?: string;

  product?: {
    id: string;
    name: string;
    image?: string;
    images?: Array<{
      url: string;
    }>;
    price: number;
    stock?: number;
  };
}
