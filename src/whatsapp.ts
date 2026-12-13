import { config } from "./config";

const url = () =>
  `https://graph.facebook.com/${config.graphVersion}/${config.phoneNumberId}/messages`;

async function post(payload: Record<string, any>) {
  if (config.simulate) {
    const shown = payload.type === "text" ? payload.text.body : `[template ${payload.template.name}]`;
    console.log(`\n🤖 → ${payload.to}\n${shown}\n`);
    return;
  }

  const res = await fetch(url(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.whatsappToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
  });

  if (!res.ok) {
    const body: any = await res.json().catch(() => ({}));
    const err = body?.error ?? {};
    throw new Error(
      `WhatsApp send failed: HTTP ${res.status}, code ${err.code ?? "?"}: ${err.message ?? "unknown error"}`
    );
  }
}

export const sendText = (to: string, body: string) =>
  post({ to, type: "text", text: { body } });

export const sendTemplate = (to: string, name: string, param: string) =>
  post({
    to,
    type: "template",
    template: {
      name,
      language: { code: "en" },
      components: [{ type: "body", parameters: [{ type: "text", text: param }] }],
    },
  });

  // Blue ticks on the user's message: a confirmation without sending a reply
export async function markRead(messageId: string) {
  if (config.simulate) {
    console.log(`✓✓ marked read: ${messageId}`);
    return;
  }
  await post({ status: "read", message_id: messageId });
}