import { config } from "./config"; // ← NEW: must be the first line, so settings are checked at startup
import { Hono } from "hono";
import { handleMessage } from "./bot";
import { runReminders } from "./reminders";

const app = new Hono();

// Health check: open the URL in a browser to confirm the server is reachable
app.get("/", (c) => c.text("PinneCheyyam is alive 🟢"));

// 1. Meta calls this ONCE when you register the webhook, to check you own the URL
app.get("/webhook", (c) => {
  const ok =
    c.req.query("hub.mode") === "subscribe" &&
    c.req.query("hub.verify_token") === config.verifyToken; // ← CHANGED (was process.env.WHATSAPP_VERIFY_TOKEN)
  return ok ? c.text(c.req.query("hub.challenge") ?? "") : c.text("forbidden", 403);
});

// 2. Meta calls this for EVERY incoming message and delivery report
app.post("/webhook", async (c) => {
  const body = await c.req.json();
  const value = body?.entry?.[0]?.changes?.[0]?.value;

  // Delivery reports (sent / delivered / read / failed)
  for (const s of value?.statuses ?? []) {
    if (s.status === "failed") {
      console.error(`❌ delivery failed → ${s.recipient_id}`, JSON.stringify(s.errors));
    } else {
      console.log(`📬 ${s.status} → ${s.recipient_id}`);
    }
  }

  // Incoming user messages
  const msg = value?.messages?.[0];
  if (msg) {
    console.log(`📩 ${msg.from}: ${msg.text?.body ?? `[${msg.type}]`}`);
    handleMessage(msg).catch((e) => console.error("handleMessage failed", e));
  }

  return c.text("ok"); // reply fast, or Meta assumes failure and retries
});

// 3. cron-job.org calls this every minute to send due reminders
app.post("/cron/reminders", async (c) => {
  if (c.req.header("x-cron-secret") !== config.cronSecret) { // ← CHANGED (was process.env.CRON_SECRET)
    return c.text("unauthorized", 401);
  }
  const sent = await runReminders();
  return c.json({ sent });
});


const port=Number(process.env.PORT ?? 3000);
export default { port, fetch: app.fetch };
console.log("🚀 PinneCheyyam listening on :3000");