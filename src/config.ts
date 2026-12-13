const SIM = process.env.SIMULATE === "1";

export type Transport = "telegram" | "whatsapp";
const rawTransport = (process.env.TRANSPORT?.trim() || "whatsapp").toLowerCase();
if (rawTransport !== "telegram" && rawTransport !== "whatsapp") {
  throw new Error(`❌ TRANSPORT must be "telegram" or "whatsapp" (got "${rawTransport}")`);
}
const TRANSPORT: Transport = rawTransport;
const TG = TRANSPORT === "telegram";

// WhatsApp settings are only checked for real WhatsApp runs (not the simulator, not Telegram)
const NEED_WA = !SIM && !TG;
// Telegram settings are only checked for real Telegram runs
const NEED_TG = !SIM && TG;

function required(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`❌ Missing ${name} in .env`);
  return v;
}

function checkWhatsAppToken(t: string) {
  if (!t.startsWith("EAA")) throw new Error("❌ WHATSAPP_TOKEN should start with 'EAA'");
  if (/\s|["']/.test(t)) throw new Error("❌ WHATSAPP_TOKEN contains spaces or quotes");
  if (t.indexOf("EAA", 4) !== -1) throw new Error("❌ WHATSAPP_TOKEN looks pasted twice");
}

// WhatsApp settings aren't needed in the terminal simulator or in Telegram mode
const whatsappToken = NEED_WA ? required("WHATSAPP_TOKEN") : "";
if (NEED_WA) checkWhatsAppToken(whatsappToken);

required("ANTHROPIC_API_KEY"); // the Anthropic SDK reads it itself; we only check it exists

export const config = {
  simulate: SIM,
  transport: TRANSPORT,

  // WhatsApp
  whatsappToken,
  phoneNumberId: NEED_WA ? required("WHATSAPP_PHONE_NUMBER_ID") : "",
  verifyToken: NEED_WA ? required("WHATSAPP_VERIFY_TOKEN") : "",
  graphVersion: process.env.GRAPH_VERSION?.trim() || "v25.0",
  reminderTemplate: process.env.REMINDER_TEMPLATE?.trim() || "",

  // Telegram
  telegramToken: NEED_TG ? required("TELEGRAM_BOT_TOKEN") : "",
  telegramSecret: NEED_TG ? required("TELEGRAM_SECRET") : "",

  // Other services
  anthropicModel: required("ANTHROPIC_MODEL"),
  databaseUrl: required("DATABASE_URL"),
  cronSecret: SIM ? "" : required("CRON_SECRET"),

  // Business rules (used in Step 3)
  trialDays: 7,
  dailyTaskLimit: 10,
  freeBeta: process.env.FREE_BETA === "1",
  paymentLink: process.env.PAYMENT_LINK?.trim() || "(payment link coming soon)",
};