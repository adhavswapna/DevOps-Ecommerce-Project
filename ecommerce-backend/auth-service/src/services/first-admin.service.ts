import { Prisma, Role } from "@prisma/client";
import { timingSafeEqual } from "crypto";

import prisma from "../db/prisma/prisma";
import { hashPassword } from "../utils/password";
import * as authProducer from "../kafka/auth.producer";

export class FirstAdminSetupCompleteError extends Error {
  constructor() {
    super("First Admin registration has already been completed.");
    this.name = "FirstAdminSetupCompleteError";
  }
}

export class InvalidSetupKeyError extends Error {
  constructor() {
    super("Invalid initial Admin setup key.");
    this.name = "InvalidSetupKeyError";
  }
}

export class SetupKeyNotConfiguredError extends Error {
  constructor() {
    super("Initial Admin setup is not configured on the server.");
    this.name = "SetupKeyNotConfiguredError";
  }
}

interface FirstAdminInput {
  name: string;
  email: string;
  password: string;
  setupKey: string;
  phone?: string;
  address?: string;
}

export class FirstAdminService {
  static async getSetupStatus() {
    const adminCount = await prisma.authUser.count({
      where: {
        role: Role.ADMIN,
      },
    });

    const setupKey = process.env.INITIAL_ADMIN_SETUP_KEY?.trim();

    const configured = Boolean(
      setupKey && setupKey.length >= 32
    );

    return {
      available: configured && adminCount === 0,
      configured,
      completed: adminCount > 0,
    };
  }

  static async registerFirstAdmin(input: FirstAdminInput) {
    const expectedKey =
      process.env.INITIAL_ADMIN_SETUP_KEY?.trim();

    if (!expectedKey || expectedKey.length < 32) {
      throw new SetupKeyNotConfiguredError();
    }

    const suppliedBuffer = Buffer.from(
      input.setupKey.trim(),
      "utf8"
    );

    const expectedBuffer = Buffer.from(
      expectedKey,
      "utf8"
    );

    if (
      suppliedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(suppliedBuffer, expectedBuffer)
    ) {
      throw new InvalidSetupKeyError();
    }

    const hashedPassword = await hashPassword(input.password);

    let admin;

    try {
      admin = await prisma.$transaction(async (tx) => {
        // Prevent simultaneous first-admin registrations.
        await tx.$queryRaw`
          SELECT pg_advisory_xact_lock(918273645::bigint)
        `;

        const existingAdmin = await tx.authUser.findFirst({
          where: {
            role: Role.ADMIN,
          },
          select: {
            id: true,
          },
        });

        if (existingAdmin) {
          throw new FirstAdminSetupCompleteError();
        }

        return tx.authUser.create({
          data: {
            name: input.name.trim(),
            email: input.email.trim().toLowerCase(),
            password: hashedPassword,
            role: Role.ADMIN,
            phone: input.phone,
            address: input.address,
            isVerified: true,
          },
        });
      });
    } catch (error) {
      if (error instanceof FirstAdminSetupCompleteError) {
        throw error;
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new Error(
          "An account with this email already exists."
        );
      }

      throw error;
    }

    // Publish the normal user-created event after database creation.
    if (process.env.ENABLE_KAFKA === "true") {
      try {
        await authProducer.publishUserCreated({
          id: admin.id,
          name: admin.name || input.name,
          email: admin.email,
          role: admin.role,
        });
      } catch (error) {
        console.error(
          "First Admin created, but Kafka event failed:",
          error
        );
      }
    }

    // The Admin must log in separately.
    return {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };
  }
}
