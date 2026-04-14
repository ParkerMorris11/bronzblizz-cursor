import { describe, expect, it } from "vitest";
import {
  appointmentSchema,
  campaignSchema,
  clientSchema,
  invoiceSchema,
  paymentSchema,
} from "./validation";

describe("validation schemas", () => {
  it("accepts and normalizes a client payload", () => {
    const result = clientSchema.parse({
      fullName: " Maya Thompson ",
      email: "maya@example.com",
      phone: "",
      skinType: "",
      notes: " VIP client ",
      marketingOptIn: true,
    });

    expect(result.fullName).toBe("Maya Thompson");
    expect(result.phone).toBeNull();
    expect(result.notes).toBe("VIP client");
  });

  it("rejects invalid payment data", () => {
    const result = paymentSchema.safeParse({
      clientId: "",
      invoiceId: "",
      amount: 0,
      method: "CARD",
      notes: "",
    });
    expect(result.success).toBe(false);
  });

  it("accepts appointment, invoice, and campaign payloads", () => {
    expect(
      appointmentSchema.safeParse({
        clientId: "client_123",
        startsAt: "2026-04-13T16:00:00.000Z",
        serviceName: "Spray Tan",
        notes: "",
      }).success,
    ).toBe(true);

    expect(
      invoiceSchema.safeParse({
        clientId: "client_123",
        totalAmount: 99,
        notes: "",
      }).success,
    ).toBe(true);

    expect(
      campaignSchema.safeParse({
        name: "Spring Promo",
        channel: "EMAIL",
        subject: "20% off this week",
        body: "Book now and save.",
      }).success,
    ).toBe(true);
  });
});
