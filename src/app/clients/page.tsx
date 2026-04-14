import { revalidatePath } from "next/cache";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { clientSchema } from "@/lib/validation";

async function createClient(formData: FormData) {
  "use server";
  const parsed = clientSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    skinType: String(formData.get("skinType") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    marketingOptIn: formData.get("marketingOptIn") === "on",
  });
  if (!parsed.success) return;

  await prisma.client.create({
    data: parsed.data,
  });
  revalidatePath("/clients");
  revalidatePath("/");
}

async function deleteClient(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.client.delete({ where: { id } });
  revalidatePath("/clients");
  revalidatePath("/");
}

export default async function ClientsPage() {
  await requireSession();

  const clients = await prisma.client.findMany({
    orderBy: { createdAt: "desc" },
    include: { appointments: true, payments: true },
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-zinc-900">Clients</h1>
        <LogoutButton />
      </header>
      <DashboardNav />

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Add client</h2>
        <form action={createClient} className="mt-4 grid gap-3 md:grid-cols-2">
          <input className="rounded border border-zinc-300 px-3 py-2" name="fullName" placeholder="Full name" required />
          <input className="rounded border border-zinc-300 px-3 py-2" name="email" placeholder="Email" type="email" />
          <input className="rounded border border-zinc-300 px-3 py-2" name="phone" placeholder="Phone" />
          <input className="rounded border border-zinc-300 px-3 py-2" name="skinType" placeholder="Skin type" />
          <textarea className="rounded border border-zinc-300 px-3 py-2 md:col-span-2" name="notes" placeholder="Notes" />
          <label className="flex items-center gap-2 text-sm text-zinc-700 md:col-span-2">
            <input type="checkbox" name="marketingOptIn" defaultChecked />
            Marketing opt-in
          </label>
          <button className="rounded bg-amber-600 px-4 py-2 font-medium text-white md:col-span-2" type="submit">
            Save client
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Client list</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-2">Name</th>
                <th className="py-2">Contact</th>
                <th className="py-2">Appointments</th>
                <th className="py-2">Payments</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id} className="border-b border-zinc-100">
                  <td className="py-3 font-medium text-zinc-900">{client.fullName}</td>
                  <td className="py-3 text-zinc-600">{client.email ?? client.phone ?? "No contact"}</td>
                  <td className="py-3 text-zinc-600">{client.appointments.length}</td>
                  <td className="py-3 text-zinc-600">{client.payments.length}</td>
                  <td className="py-3">
                    <form action={deleteClient}>
                      <input type="hidden" name="id" value={client.id} />
                      <button className="text-red-600 hover:underline" type="submit">
                        Delete
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
