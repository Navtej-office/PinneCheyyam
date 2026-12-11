const SIM = process.env.SIMULATE === "1";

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

// WhatsApp settings aren't needed in the terminal simulator
const whatsappToken = SIM ? "" : required("WHATSAPP_TOKEN");
if (!SIM) checkWhatsAppToken(whatsappToken);

required("ANTHROPIC_API_KEY"); // the Anthropic SDK reads it itself; we only check it exists

export const config = {
  simulate: SIM,

  // WhatsApp
  whatsappToken,
  phoneNumberId: SIM ? "" : required("WHATSAPP_PHONE_NUMBER_ID"),
  verifyToken: SIM ? "" : required("WHATSAPP_VERIFY_TOKEN"),
  graphVersion: process.env.GRAPH_VERSION?.trim() || "v25.0",
  reminderTemplate: process.env.REMINDER_TEMPLATE?.trim() || "",

  // Other services
  anthropicModel: required("ANTHROPIC_MODEL"),
  databaseUrl: required("DATABASE_URL"),
  cronSecret: SIM ? "" : required("CRON_SECRET"),

  // Business rules (used in Step 3)
  trialDays: 7,
  dailyTaskLimit: 10,
  paymentLink: process.env.PAYMENT_LINK?.trim() || "(payment link coming soon)",
};