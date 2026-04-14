import { revalidatePath } from "next/cache";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { sendEmailMessage, sendSmsMessage } from "@/lib/messaging";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { campaignSchema } from "@/lib/validation";

async function createCampaign(formData: FormData) {
  "use server";
  const parsed = campaignSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    channel: String(formData.get("channel") ?? "EMAIL"),
    subject: String(formData.get("subject") ?? ""),
    body: String(formData.get("body") ?? ""),
  });
  if (!parsed.success) return;

  const targetClients = await prisma.client.findMany({
    where: { marketingOptIn: true },
  });

  const campaign = await prisma.campaign.create({
    data: {
      name: parsed.data.name,
      channel: parsed.data.channel,
      subject: parsed.data.subject,
      body: parsed.data.body,
      status: "DRAFT",
      recipients: {
        create: targetClients
          .map((client) => {
            const destination = parsed.data.channel === "SMS" ? client.phone : client.email;
            if (!destination) return null;
            return {
              clientId: client.id,
              destination,
            };
          })
          .filter((item): item is { clientId: string; destination: string } => !!item),
      },
    },
  });

  if (!campaign.id) return;
  revalidatePath("/campaigns");
}

async function sendCampaign(formData: FormData) {
  "use server";
  const campaignId = String(formData.get("campaignId") ?? "");
  if (!campaignId) return;

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { recipients: true },
  });

  if (!campaign || campaign.recipients.length === 0) return;

  if (campaign.recipients.length > 100) {
    throw new Error("Campaign too large. Split into smaller batches.");
  }

  if (campaign.sentAt && Date.now() - campaign.sentAt.getTime() < 60_000) {
    throw new Error("Please wait a minute before resending this campaign.");
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: { status: "QUEUED" },
  });

  let failures = 0;
  for (const recipient of campaign.recipients) {
    try {
      const result =
        campaign.channel === "SMS"
          ? await sendSmsMessage({ to: recipient.destination, body: campaign.body })
          : await sendEmailMessage({
              to: recipient.destination,
              subject: campaign.subject ?? campaign.name,
              body: campaign.body,
            });

      await prisma.campaignRecipient.update({
        where: { id: recipient.id },
        data: {
          status: result.skipped ? "FAILED" : "SENT",
          providerId: result.providerId,
          sentAt: result.skipped ? null : new Date(),
          errorMessage: result.skipped ? "Messaging provider not configured." : null,
        },
      });

      if (result.skipped) failures += 1;
    } catch (error) {
      failures += 1;
      await prisma.campaignRecipient.update({
        where: { id: recipient.id },
        data: {
          status: "FAILED",
          errorMessage: error instanceof Error ? error.message : "Unknown send error",
        },
      });
    }
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: {
      status: failures === 0 ? "SENT" : failures === campaign.recipients.length ? "FAILED" : "PARTIAL",
      sentAt: new Date(),
    },
  });

  revalidatePath("/campaigns");
}

export default async function CampaignsPage() {
  await requireSession();
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      recipients: true,
    },
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-zinc-900">Campaigns</h1>
        <LogoutButton />
      </header>
      <DashboardNav />

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Create campaign</h2>
        <form action={createCampaign} className="mt-4 space-y-3">
          <input className="w-full rounded border border-zinc-300 px-3 py-2" name="name" placeholder="Campaign name" required />
          <select className="w-full rounded border border-zinc-300 px-3 py-2" name="channel">
            <option value="EMAIL">Email</option>
            <option value="SMS">SMS</option>
          </select>
          <input className="w-full rounded border border-zinc-300 px-3 py-2" name="subject" placeholder="Email subject (optional for SMS)" />
          <textarea className="w-full rounded border border-zinc-300 px-3 py-2" rows={4} name="body" placeholder="Campaign message" required />
          <button className="rounded bg-amber-600 px-4 py-2 font-medium text-white" type="submit">
            Save draft
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-medium">Campaign list</h2>
        <div className="mt-4 space-y-3">
          {campaigns.map((campaign) => (
            <article key={campaign.id} className="rounded border border-zinc-200 p-3">
              <p className="font-medium text-zinc-900">{campaign.name}</p>
              <p className="text-sm text-zinc-600">
                {campaign.channel} - {campaign.status} - Recipients: {campaign.recipients.length}
              </p>
              <form action={sendCampaign} className="mt-2">
                <input type="hidden" name="campaignId" value={campaign.id} />
                <button className="rounded border border-zinc-300 px-3 py-1 text-sm" type="submit">
                  Send now
                </button>
              </form>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
