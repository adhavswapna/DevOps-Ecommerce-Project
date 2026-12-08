
export interface OrderCreatedEvent {
  orderId: string;
  userId: string;
  userEmail: string;
  totalAmount: number;
  paymentMethod: string;
  items: {
    productId: string;
    quantity: number;
    price: number;
  }[];
}

export interface OrderCancelledEvent {
  orderId: string;
  userId: string;
}

