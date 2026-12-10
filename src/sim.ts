import { handleMessage } from "./bot";
import { runReminders } from "./reminders";

const FAKE_USER = "919999999999";

setInterval(() => runReminders().catch(console.error), 30_000);

console.log("💬 Type like a WhatsApp user (Ctrl+C to quit)\n");
for await (const line of console) {
  const text = line.trim();
  if (!text) continue;
  await handleMessage({
    from: FAKE_USER,
    id: `sim-${crypto.randomUUID()}`,
    type: "text",
    text: { body: text },
  }).catch(console.error);
}