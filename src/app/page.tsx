import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { currency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";

export default async function HomePage() {
  await requireSession();

  const [clients, appointments, todayRevenue, pendingInvoices] = await Promise.all([
    prisma.client.count(),
    prisma.appointment.count({
      where: { status: "SCHEDULED" },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: {
        status: "PAID",
        paidAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    }),
    prisma.invoice.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-900">Bronz Bliss Dashboard</h1>
          <p className="text-sm text-zinc-600">Your daily operations at a glance.</p>
        </div>
        <LogoutButton />
      </header>

      <DashboardNav />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm text-zinc-500">Total clients</h2>
          <p className="mt-2 text-2xl font-semibold">{clients}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm text-zinc-500">Upcoming appointments</h2>
          <p className="mt-2 text-2xl font-semibold">{appointments}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm text-zinc-500">Revenue today</h2>
          <p className="mt-2 text-2xl font-semibold">{currency(todayRevenue._sum.amount ?? 0)}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm text-zinc-500">Pending invoices</h2>
          <p className="mt-2 text-2xl font-semibold">{pendingInvoices}</p>
        </article>
      </section>
    </main>
  );
}
