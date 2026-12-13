import { config } from "./config"; // ← must be the first line, so settings are checked at startup
import { Hono } from "hono";
import { timingSafeEqual } from "node:crypto";
import { handleMessage } from "./bot";
import { runReminders } from "./reminders";

const app = new Hono();

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

// Who originally wrote a forwarded message, and when
function forwardInfo(o: any) {
  const from =
    o.sender_user?.first_name ??      // a normal person
    o.sender_user_name ??             // a person who hides their account
    o.chat?.title ??                  // forwarded from a group
    o.sender_chat?.title ??           // forwarded from a channel
    "someone";
  return { from, date: new Date(o.date * 1000) }; // Telegram gives seconds → JS needs ms
}

// Turn a Telegram message into the same shape the WhatsApp webhook gives handleMessage
function toBotMessage(m: any) {
  const chat = `tg:${m.chat.id}`;
  let body: string | undefined = typeof m.text === "string" ? m.text : undefined;
  // /start and /help (also "/help@MyBot") → the word that triggers the help reply
  if (body && /^\/(start|help)(@\w+)?\b/i.test(body.trim())) body = "help";
  return {
    from: chat,
    id: `${chat}:${m.message_id}`,
    timestamp: String(m.date),
    type: body !== undefined ? "text" : "unsupported",
    ...(body !== undefined && { text: { body } }),
    ...(m.reply_to_message && { context: { id: `${chat}:${m.reply_to_message.message_id}` } }),
    ...(m.forward_origin && { forwarded: forwardInfo(m.forward_origin) }), // ← NEW: forwarded messages
  };
}

// Health check: open the URL in a browser to confirm the server is reachable
app.get("/", (c) => c.text("PinneCheyyam is alive 🟢"));

if (config.transport === "whatsapp") {
  // 1. Meta calls this ONCE when you register the webhook, to check you own the URL
  app.get("/webhook", (c) => {
    const ok =
      c.req.query("hub.mode") === "subscribe" &&
      c.req.query("hub.verify_token") === config.verifyToken;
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
}

if (config.transport === "telegram") {
  // Telegram calls this for every update; the secret header proves it's really Telegram
  app.post("/telegram", async (c) => {
    const secret = c.req.header("x-telegram-bot-api-secret-token") ?? "";
    if (!config.telegramSecret || !safeEqual(secret, config.telegramSecret)) {
      return c.text("unauthorized", 401);
    }

    const update: any = await c.req.json().catch(() => null);
    const m = update?.message;
    // Only plain messages from private chats; edits, groups, channels etc. are ignored
    if (!m || m.chat?.type !== "private") return c.text("ok");

    const msg = toBotMessage(m);
    const fwdNote = msg.forwarded ? ` (fwd from ${msg.forwarded.from})` : "";
    console.log(`📩 ${msg.from}${fwdNote}: ${msg.text?.body ?? `[${msg.type}]`}`);
    handleMessage(msg).catch((e) => console.error("handleMessage failed", e));

    return c.text("ok"); // reply fast, or Telegram retries
  });
}

// 3. Optional outside trigger (e.g. cron-job.org) to send due reminders
app.post("/cron/reminders", async (c) => {
  if (c.req.header("x-cron-secret") !== config.cronSecret) {
    return c.text("unauthorized", 401);
  }
  const sent = await runReminders();
  return c.json({ sent });
});

// 4. Reminder clock: check for due reminders every minute (not in the simulator).
//    Safe even if /cron/reminders is also called: reminders are claimed with SKIP LOCKED.
if (!config.simulate) {
  setInterval(() => {
    runReminders().catch((e) => console.error("⏰ reminder loop failed:", e));
  }, 60_000);
}

const port = Number(process.env.PORT ?? 3000);
export default { port, fetch: app.fetch };
console.log(`🚀 PinneCheyyam listening on :${port}`);