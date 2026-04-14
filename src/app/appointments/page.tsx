import { revalidatePath } from "next/cache";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { shortDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { appointmentSchema } from "@/lib/validation";

async function createAppointment(formData: FormData) {
  "use server";
  const startsAtRaw = String(formData.get("startsAt") ?? "");
  const startsAtDate = new Date(startsAtRaw);
  if (Number.isNaN(startsAtDate.getTime())) return;

  const parsed = appointmentSchema.safeParse({
    clientId: String(formData.get("clientId") ?? ""),
    startsAt: startsAtDate.toISOString(),
    serviceName: String(formData.get("serviceName") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.success) return;

  await prisma.appointment.create({
    data: {
      clientId: parsed.data.clientId,
      startsAt: new Date(parsed.data.startsAt),
      serviceName: parsed.data.serviceName,
      notes: parsed.data.notes,
    },
  });

  revalidatePath("/appointments");
  revalidatePath("/");
}

async function updateStatus(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !status) return;

  await prisma.appointment.update({
    where: { id },
    data: { status: status as "SCHEDULED" | "COMPLETED" | "CANCELED" | "NO_SHOW" },
  });
  revalidatePath("/appointments");
  revalidatePath("/");
}

export default async function AppointmentsPage() {
  await requireSession();

  const [clients, appointments] = await Promise.all([
    prisma.client.findMany({ orderBy: { fullName: "asc" } }),
    prisma.appointment.findMany({
      orderBy: { startsAt: "asc" },
      include: { client: true },
    }),
  ]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-zinc-900">Appointments</h1>
        <LogoutButton />
      </header>
      <DashboardNav />

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Book appointment</h2>
        <form action={createAppointment} className="mt-4 grid gap-3 md:grid-cols-2">
          <select className="rounded border border-zinc-300 px-3 py-2" name="clientId" required>
            <option value="">Select client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.fullName}
              </option>
            ))}
          </select>
          <input className="rounded border border-zinc-300 px-3 py-2" name="serviceName" placeholder="Service name" required />
          <input className="rounded border border-zinc-300 px-3 py-2" type="datetime-local" name="startsAt" required />
          <textarea className="rounded border border-zinc-300 px-3 py-2" name="notes" placeholder="Notes" />
          <button className="rounded bg-amber-600 px-4 py-2 font-medium text-white md:col-span-2" type="submit">
            Save appointment
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Schedule</h2>
        <div className="mt-4 space-y-3">
          {appointments.map((item) => (
            <article key={item.id} className="rounded border border-zinc-200 p-3">
              <p className="font-medium text-zinc-900">{item.client.fullName}</p>
              <p className="text-sm text-zinc-600">
                {item.serviceName} on {shortDate(item.startsAt)}
              </p>
              <form action={updateStatus} className="mt-2 flex items-center gap-2">
                <input type="hidden" name="id" value={item.id} />
                <select className="rounded border border-zinc-300 px-2 py-1 text-sm" name="status" defaultValue={item.status}>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELED">Canceled</option>
                  <option value="NO_SHOW">No show</option>
                </select>
                <button className="rounded border border-zinc-300 px-3 py-1 text-sm" type="submit">
                  Update
                </button>
              </form>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
