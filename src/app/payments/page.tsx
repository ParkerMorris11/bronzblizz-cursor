import { revalidatePath } from "next/cache";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { currency, shortDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { invoiceSchema, paymentSchema } from "@/lib/validation";

async function createInvoice(formData: FormData) {
  "use server";
  const parsed = invoiceSchema.safeParse({
    clientId: String(formData.get("clientId") ?? ""),
    totalAmount: Number(formData.get("totalAmount") ?? 0),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.success) return;

  await prisma.invoice.create({
    data: parsed.data,
  });
  revalidatePath("/payments");
}

async function recordPayment(formData: FormData) {
  "use server";
  const parsed = paymentSchema.safeParse({
    clientId: String(formData.get("clientId") ?? ""),
    invoiceId: String(formData.get("invoiceId") ?? ""),
    amount: Number(formData.get("amount") ?? 0),
    method: String(formData.get("method") ?? "CARD"),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.success) return;

  await prisma.payment.create({
    data: {
      clientId: parsed.data.clientId,
      invoiceId: parsed.data.invoiceId,
      amount: parsed.data.amount,
      method: parsed.data.method,
      status: "PAID",
      notes: parsed.data.notes,
    },
  });

  if (parsed.data.invoiceId) {
    await prisma.invoice.update({
      where: { id: parsed.data.invoiceId },
      data: { status: "PAID" },
    });
  }

  revalidatePath("/payments");
  revalidatePath("/");
}

export default async function PaymentsPage() {
  await requireSession();
  const [clients, invoices, payments] = await Promise.all([
    prisma.client.findMany({ orderBy: { fullName: "asc" } }),
    prisma.invoice.findMany({ orderBy: { createdAt: "desc" }, include: { client: true } }),
    prisma.payment.findMany({ orderBy: { createdAt: "desc" }, include: { client: true, invoice: true } }),
  ]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-zinc-900">Payments and invoices</h1>
        <LogoutButton />
      </header>
      <DashboardNav />

      <section className="grid gap-4 lg:grid-cols-2">
        <form action={createInvoice} className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-medium">Create invoice</h2>
          <div className="mt-4 space-y-3">
            <select className="w-full rounded border border-zinc-300 px-3 py-2" name="clientId" required>
              <option value="">Select client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.fullName}
                </option>
              ))}
            </select>
            <input className="w-full rounded border border-zinc-300 px-3 py-2" name="totalAmount" type="number" min="1" step="0.01" placeholder="Amount" required />
            <textarea className="w-full rounded border border-zinc-300 px-3 py-2" name="notes" placeholder="Notes" />
            <button className="rounded bg-amber-600 px-4 py-2 font-medium text-white" type="submit">
              Save invoice
            </button>
          </div>
        </form>

        <form action={recordPayment} className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-medium">Record payment</h2>
          <div className="mt-4 space-y-3">
            <select className="w-full rounded border border-zinc-300 px-3 py-2" name="clientId" required>
              <option value="">Select client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.fullName}
                </option>
              ))}
            </select>
            <select className="w-full rounded border border-zinc-300 px-3 py-2" name="invoiceId">
              <option value="">No linked invoice</option>
              {invoices.map((invoice) => (
                <option key={invoice.id} value={invoice.id}>
                  {invoice.client.fullName} - {currency(invoice.totalAmount)}
                </option>
              ))}
            </select>
            <input className="w-full rounded border border-zinc-300 px-3 py-2" name="amount" type="number" min="1" step="0.01" placeholder="Amount paid" required />
            <select className="w-full rounded border border-zinc-300 px-3 py-2" name="method">
              <option value="CARD">Card</option>
              <option value="CASH">Cash</option>
              <option value="ONLINE">Online</option>
              <option value="OTHER">Other</option>
            </select>
            <textarea className="w-full rounded border border-zinc-300 px-3 py-2" name="notes" placeholder="Notes" />
            <button className="rounded bg-zinc-900 px-4 py-2 font-medium text-white" type="submit">
              Save payment
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Recent payments</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {payments.map((payment) => (
            <li key={payment.id} className="rounded border border-zinc-200 p-3">
              {payment.client.fullName} paid {currency(payment.amount)} via {payment.method} on {shortDate(payment.paidAt)}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
