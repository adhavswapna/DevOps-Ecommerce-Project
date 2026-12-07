import { getProducer } from "./kafka.client";
import { PRODUCT_TOPICS } from "./product.topics";

import {
  ProductCreatedEvent,
  ProductUpdatedEvent,
  ProductDeletedEvent,
  ProductSubmittedEvent,
  ProductApprovedEvent,
  ProductRejectedEvent,
  ProductChangesRequestedEvent,
  ProductResubmittedEvent,
} from "./product.events";

const publishEvent = async (topic: string, data: unknown) => {
  try {
    const producer = await getProducer();

    if (!producer) {
      console.log(`Kafka disabled. Skipping event: ${topic}`);
      return;
    }

    await producer.send({
      topic,
      messages: [{ value: JSON.stringify(data) }],
    });

    console.log(`📤 ${topic} event sent`);
  } catch (error) {
    // A Kafka failure must not undo an already-saved database operation.
    console.error(`❌ Failed to publish ${topic}:`, error);
  }
};

// Existing product events
export const publishProductCreated = (data: ProductCreatedEvent) =>
  publishEvent(PRODUCT_TOPICS.PRODUCT_CREATED, data);

export const publishProductUpdated = (data: ProductUpdatedEvent) =>
  publishEvent(PRODUCT_TOPICS.PRODUCT_UPDATED, data);

export const publishProductDeleted = (data: ProductDeletedEvent) =>
  publishEvent(PRODUCT_TOPICS.PRODUCT_DELETED, data);

// Product approval workflow events
export const publishProductSubmitted = (data: ProductSubmittedEvent) =>
  publishEvent(PRODUCT_TOPICS.PRODUCT_SUBMITTED, data);

export const publishProductApproved = (data: ProductApprovedEvent) =>
  publishEvent(PRODUCT_TOPICS.PRODUCT_APPROVED, data);

export const publishProductRejected = (data: ProductRejectedEvent) =>
  publishEvent(PRODUCT_TOPICS.PRODUCT_REJECTED, data);

export const publishProductChangesRequested = (
  data: ProductChangesRequestedEvent
) => publishEvent(PRODUCT_TOPICS.PRODUCT_CHANGES_REQUESTED, data);

export const publishProductResubmitted = (data: ProductResubmittedEvent) =>
  publishEvent(PRODUCT_TOPICS.PRODUCT_RESUBMITTED, data);
