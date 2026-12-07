import { Kafka, Producer } from "kafkajs";

const kafka = new Kafka({
  clientId:
    process.env.KAFKA_CLIENT_ID ||
    process.env.SERVICE_NAME ||
    "product-service",

  brokers: [
    process.env.KAFKA_BROKER || "kafka:9092",
  ],
});

let producer: Producer | null = null;

export async function getProducer(): Promise<Producer | null> {
  if (process.env.ENABLE_KAFKA !== "true") {
    return null;
  }

  if (!producer) {
    producer = kafka.producer();

    await producer.connect();

    console.log("✅ Kafka connected");
  }

  return producer;
}
