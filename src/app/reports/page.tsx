import { endOfDay, format, startOfDay, subDays } from "date-fns";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { RevenueChart } from "@/components/revenue-chart";
import { currency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";

export default async function ReportsPage() {
  await requireSession();

  const now = new Date();
  const weekStart = subDays(now, 6);

  const [paidPayments, appointments, totalClients, repeatClients] = await Promise.all([
    prisma.payment.findMany({
      where: { paidAt: { gte: startOfDay(weekStart), lte: endOfDay(now) }, status: "PAID" },
      select: { amount: true, paidAt: true },
    }),
    prisma.appointment.count({ where: { startsAt: { gte: startOfDay(weekStart), lte: endOfDay(now) } } }),
    prisma.client.count(),
    prisma.client.count({
      where: {
        appointments: { some: {} },
        payments: { some: {} },
      },
    }),
  ]);

  const chartData = Array.from({ length: 7 }).map((_, index) => {
    const day = startOfDay(subDays(now, 6 - index));
    const nextDay = endOfDay(day);
    const revenue = paidPayments
      .filter((payment) => payment.paidAt >= day && payment.paidAt <= nextDay)
      .reduce((sum, payment) => sum + payment.amount, 0);

    return {
      day: format(day, "EEE"),
      revenue,
    };
  });

  const weeklyRevenue = paidPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const retentionRate = totalClients === 0 ? 0 : Math.round((repeatClients / totalClients) * 100);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-zinc-900">Reports</h1>
        <LogoutButton />
      </header>
      <DashboardNav />

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm text-zinc-500">Weekly revenue</h2>
          <p className="mt-2 text-2xl font-semibold">{currency(weeklyRevenue)}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm text-zinc-500">Appointments (7 days)</h2>
          <p className="mt-2 text-2xl font-semibold">{appointments}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-sm text-zinc-500">Repeat client rate</h2>
          <p className="mt-2 text-2xl font-semibold">{retentionRate}%</p>
        </article>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Revenue trend</h2>
        <div className="mt-4">
          <RevenueChart data={chartData} />
        </div>
      </section>
    </main>
  );
}
