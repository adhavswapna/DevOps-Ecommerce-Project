import { consumer } from "./kafka.client";
import { NOTIFICATION_TOPICS } from "./notification.topics";
import { sendToUser } from "../websocket/websocket";

interface NotificationPayload {
  userId: string;
  type: string;
  message: string;
  productId?: string;
  productName?: string;
  vendorId?: string;
  status?: string;
  reason?: string;
  adminId?: string;
  occurredAt?: string;
}

export const startKafkaConsumer = async () => {
  await consumer.connect();

  await consumer.subscribe({
    topics: Object.values(NOTIFICATION_TOPICS),
  });

  console.log("📡 Kafka Consumer Connected");

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      try {
        const data = JSON.parse(
          message.value?.toString() || "{}"
        );

        if (!data.userId) {
          console.warn(`⚠️ Event ${topic} has no userId`);
          return;
        }

        console.log(`📩 Event received: ${topic}`);

        let notification: NotificationPayload = {
          userId: data.userId,
          type: "GENERAL",
          message: "New notification",
        };

        switch (topic) {
          case NOTIFICATION_TOPICS.CART_ITEM_ADDED:
            notification = {
              userId: data.userId,
              type: "CART",
              message: "Item added to cart 🛒",
            };
            break;

          case NOTIFICATION_TOPICS.CART_ITEM_REMOVED:
            notification = {
              userId: data.userId,
              type: "CART",
              message: "Item removed from cart ❌",
            };
            break;

          case NOTIFICATION_TOPICS.ORDER_CREATED:
            notification = {
              userId: data.userId,
              type: "ORDER",
              message: "Order placed successfully ✅",
            };
            break;

          case NOTIFICATION_TOPICS.ORDER_SHIPPED:
            notification = {
              userId: data.userId,
              type: "ORDER",
              message: "Your order is shipped 🚚",
            };
            break;

          case NOTIFICATION_TOPICS.ORDER_DELIVERED:
            notification = {
              userId: data.userId,
              type: "ORDER",
              message: "Order delivered 🎉",
            };
            break;

          case NOTIFICATION_TOPICS.PAYMENT_SUCCESS:
            notification = {
              userId: data.userId,
              type: "PAYMENT",
              message: "Payment successful 💳",
            };
            break;

          case NOTIFICATION_TOPICS.PAYMENT_FAILED:
            notification = {
              userId: data.userId,
              type: "PAYMENT",
              message: "Payment failed ❌",
            };
            break;

          case NOTIFICATION_TOPICS.RETURN_REQUESTED:
            notification = {
              userId: data.userId,
              type: "RETURN",
              message: "Return requested 🔁",
            };
            break;

          // PRODUCT SUBMITTED
          case NOTIFICATION_TOPICS.PRODUCT_SUBMITTED:
            notification = {
              userId: data.userId,
              type: "PRODUCT",
              message: `Your product "${data.productName}" has been submitted for admin review.`,
              productId: data.productId,
              productName: data.productName,
              vendorId: data.vendorId,
              status: data.status,
              occurredAt: data.occurredAt,
            };
            break;

          // PRODUCT RESUBMITTED
          case NOTIFICATION_TOPICS.PRODUCT_RESUBMITTED:
            notification = {
              userId: data.userId,
              type: "PRODUCT",
              message: `Your updated product "${data.productName}" has been resubmitted for admin review.`,
              productId: data.productId,
              productName: data.productName,
              vendorId: data.vendorId,
              status: data.status,
              occurredAt: data.occurredAt,
            };
            break;

          // PRODUCT APPROVED
          case NOTIFICATION_TOPICS.PRODUCT_APPROVED:
            notification = {
              userId: data.userId,
              type: "PRODUCT",
              message: `Congratulations! Your product "${data.productName}" has been approved and is now eligible to appear in the store.`,
              productId: data.productId,
              productName: data.productName,
              vendorId: data.vendorId,
              status: data.status,
              adminId: data.adminId,
              occurredAt: data.occurredAt,
            };
            break;

          // PRODUCT REJECTED
          case NOTIFICATION_TOPICS.PRODUCT_REJECTED:
            notification = {
              userId: data.userId,
              type: "PRODUCT",
              message: `Your product "${data.productName}" was rejected. Reason: ${data.reason}`,
              productId: data.productId,
              productName: data.productName,
              vendorId: data.vendorId,
              status: data.status,
              reason: data.reason,
              adminId: data.adminId,
              occurredAt: data.occurredAt,
            };
            break;

          // PRODUCT CHANGES REQUESTED
          case NOTIFICATION_TOPICS.PRODUCT_CHANGES_REQUESTED:
            notification = {
              userId: data.userId,
              type: "PRODUCT",
              message: `Changes have been requested for your product "${data.productName}". Reason: ${data.reason}`,
              productId: data.productId,
              productName: data.productName,
              vendorId: data.vendorId,
              status: data.status,
              reason: data.reason,
              adminId: data.adminId,
              occurredAt: data.occurredAt,
            };
            break;
        }

        // Send notification only to the relevant vendor.
        sendToUser(notification.userId, notification);

      } catch (err) {
        console.error(
          "❌ Kafka message processing failed:",
          err
        );
      }
    },
  });
};
