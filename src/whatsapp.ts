const SIM = process.env.SIMULATE === "1";

const url = () =>
  `https://graph.facebook.com/${process.env.GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

async function post(payload: Record<string, any>) {
  if (SIM) {
    const shown = payload.type === "text" ? payload.text.body : `[template ${payload.template.name}]`;
    console.log(`\n🤖 → ${payload.to}\n${shown}\n`);
    return;
  }
  const res = await fetch(url(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
  });
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${await res.text()}`);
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