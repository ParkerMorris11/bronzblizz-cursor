import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { createSqliteAdapter } from "../src/lib/prisma-adapter";

const prisma = new PrismaClient({
  adapter: createSqliteAdapter(),
});

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL ?? "owner@bronzbliss.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { passwordHash, name: "Bronz Bliss Owner" },
    create: {
      email: adminEmail,
      passwordHash,
      name: "Bronz Bliss Owner",
    },
  });

  const existingClients = await prisma.client.count();
  if (existingClients > 0) {
    return;
  }

  const maya = await prisma.client.create({
    data: {
      fullName: "Maya Thompson",
      email: "maya@example.com",
      phone: "801-555-0144",
      skinType: "Type III",
      notes: "Prefers evening appointments.",
      marketingOptIn: true,
    },
  });

  const aria = await prisma.client.create({
    data: {
      fullName: "Aria Collins",
      email: "aria@example.com",
      phone: "801-555-0198",
      skinType: "Type II",
      notes: "Loves monthly package deals.",
      marketingOptIn: true,
    },
  });

  const invoice = await prisma.invoice.create({
    data: {
      clientId: maya.id,
      totalAmount: 99,
      status: "PENDING",
      notes: "3-session glow package",
    },
  });

  await prisma.payment.create({
    data: {
      clientId: aria.id,
      amount: 45,
      method: "CARD",
      status: "PAID",
      notes: "Single spray tan session",
    },
  });

  await prisma.appointment.createMany({
    data: [
      {
        clientId: maya.id,
        startsAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
        serviceName: "Spray Tan Deluxe",
        status: "SCHEDULED",
      },
      {
        clientId: aria.id,
        startsAt: new Date(Date.now() + 1000 * 60 * 60 * 48),
        serviceName: "Express Tan",
        status: "SCHEDULED",
      },
    ],
  });

  await prisma.payment.create({
    data: {
      clientId: maya.id,
      invoiceId: invoice.id,
      amount: 99,
      method: "ONLINE",
      status: "PAID",
      notes: "Paid invoice in full",
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
