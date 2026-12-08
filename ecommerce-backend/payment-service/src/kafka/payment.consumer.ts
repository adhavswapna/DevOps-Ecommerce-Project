
// src/kafka/payment.consumer.ts

import { getKafkaConsumer } from "./kafka-client";
import { PAYMENT_TOPICS } from "./payment.topics";
import { OrderCreatedEvent } from "./payment.events";
import {
  publishPaymentSuccess,
  publishPaymentFailed,
} from "./payment.producer";

export async function startPaymentConsumer() {
  const consumer = await getKafkaConsumer();

  if (!consumer) {
    console.log("⚠️ Kafka disabled for payment-service");
    return;
  }

  await consumer.subscribe({
    topic: PAYMENT_TOPICS.ORDER_CREATED,
    fromBeginning: false,
  });

  console.log("💳 Payment Kafka consumer started");

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      if (!message.value) return;

      let payload: OrderCreatedEvent;

      try {
        payload = JSON.parse(message.value.toString());
      } catch (error) {
        console.error("❌ Invalid Kafka payload:", error);
        return;
      }

      console.log(`📦 New order received: ${payload.orderId}`);

      // COD orders must not enter online payment processing.
      if (payload.paymentMethod?.toUpperCase() === "COD") {
        console.log(
          `💵 COD order ${payload.orderId}: skipping online payment processing`
        );
        return;
      }

      // Only ONLINE orders should be processed here.
      if (payload.paymentMethod?.toUpperCase() !== "ONLINE") {
        console.warn(
          `⚠️ Unknown payment method for order ${payload.orderId}:`,
          payload.paymentMethod
        );
        return;
      }

      console.log(`💰 Processing ONLINE payment for order: ${payload.orderId}`);

      try {
        /*
          Demo payment simulation.
          Replace with actual Razorpay/Stripe gateway verification
          before using this flow in production.
        */

        const paymentId = "pay_" + Date.now();

        await publishPaymentSuccess({
          orderId: payload.orderId,
          paymentId,
          amount: payload.totalAmount,
          userEmail: payload.userEmail,
          completedAt: new Date().toISOString(),
        });

        console.log(`✅ Payment success for order ${payload.orderId}`);
      } catch (error) {
        console.error(`❌ Payment failed for order ${payload.orderId}`, error);

        await publishPaymentFailed({
          orderId: payload.orderId,
          reason: "PAYMENT_FAILED",
          userEmail: payload.userEmail,
          failedAt: new Date().toISOString(),
        });
      }
    },
  });
}

