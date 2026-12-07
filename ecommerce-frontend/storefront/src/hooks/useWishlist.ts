"use client";

import { useEffect } from "react";
import { useWishlistStore } from "@/store/wishlistStore";
import { useCartStore } from "@/store/cartStore";

export const useWishlist = () => {
  const wishlist = useWishlistStore((s) => s.wishlist);
  const loading = useWishlistStore((s) => s.loading);

  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const addItem = useWishlistStore((s) => s.addItem);
  const removeItem = useWishlistStore((s) => s.removeItem);
  const clear = useWishlistStore((s) => s.clear);

  const addCartItem = useCartStore((s) => s.addItem);

  const moveToCart = async (itemId: string) => {
    const item = wishlist.find((entry) => entry.id === itemId);

    if (!item) {
      return;
    }

    const price = Number(item.price ?? item.product?.price);

    if (!Number.isFinite(price) || price < 0) {
      return;
    }

    await addCartItem(
      item.productId,
      item.quantity ?? 1,
      price
    );

    await removeItem(itemId);
  };

  useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  return {
    wishlist,
    loading,
    fetchWishlist,
    addItem,
    removeItem,
    remove: removeItem,
    moveToCart,
    clear,
    isWishlisted: useWishlistStore((s) => s.isWishlisted),
  };
};
