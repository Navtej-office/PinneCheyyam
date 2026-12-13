// Registers https://<PUBLIC_URL>/telegram as this bot's webhook, then prints the webhook info.
// Usage: bun run tg:webhook   (Bun loads .env automatically). Never prints the token.

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_SECRET?.trim();
const publicUrl = process.env.PUBLIC_URL?.trim().replace(/\/+$/, "");

for (const [name, v] of [["TELEGRAM_BOT_TOKEN", token], ["TELEGRAM_SECRET", secret], ["PUBLIC_URL", publicUrl]]) {
  if (!v) {
    console.error(`❌ Missing ${name} in .env`);
    process.exit(1);
  }
}
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret!)) {
  console.error("❌ TELEGRAM_SECRET may only contain A-Z, a-z, 0-9, _ and - (1-256 chars)");
  process.exit(1);
}
if (!publicUrl!.startsWith("https://")) {
  console.error("❌ PUBLIC_URL must start with https:// (Telegram requires HTTPS)");
  process.exit(1);
}

async function api(method: string, payload?: Record<string, unknown>) {
  // The token is in the URL: never log the URL or raw fetch errors
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload ?? {}),
  }).catch(() => {
    throw new Error(`${method}: network error`);
  });
  const body: any = await res.json().catch(() => ({ ok: false }));
  if (!body.ok) throw new Error(`${method} failed: ${body.error_code ?? res.status} ${body.description ?? "unknown error"}`);
  return body.result;
}

try {
  const url = `${publicUrl}/telegram`;
  await api("setWebhook", { url, secret_token: secret });
  console.log(`✅ Webhook set to ${url}`);
  console.log(JSON.stringify(await api("getWebhookInfo"), null, 2));
} catch (e) {
  console.error(`❌ ${(e as Error).message}`);
  process.exit(1);
}
