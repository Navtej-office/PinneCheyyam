import { config } from "./config";

// Telegram users are stored as "tg:<chatId>"; messages as "tg:<chatId>:<messageId>"
export const isTg = (id: string) => id.startsWith("tg:");

const TG_ID_RE = /^tg:(-?\d+)(?::(\d+))?$/;

export function tgChatId(id: string): string {
  const m = TG_ID_RE.exec(id);
  if (!m) throw new Error(`Not a Telegram id: ${id}`);
  return m[1]!;
}

function tgMessageRef(id: string): { chatId: string; messageId: number } {
  const m = TG_ID_RE.exec(id);
  if (!m || !m[2]) throw new Error(`Not a Telegram message id: ${id}`);
  return { chatId: m[1]!, messageId: Number(m[2]) };
}

type TgResponse = {
  ok: boolean;
  result?: any;
  error_code?: number;
  description?: string;
  parameters?: { retry_after?: number };
};

async function tgApi(method: string, payload: Record<string, unknown>) {
  // The token lives in the URL, so never log this URL or the raw fetch error
  const res = await fetch(`https://api.telegram.org/bot${config.telegramToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {
    throw new Error(`Telegram ${method} failed: network error`);
  });
  const body = (await res.json().catch(() => ({ ok: false }))) as TgResponse;
  return { status: res.status, body };
}

export async function tgSend(to: string, text: string): Promise<string> {
  const chatId = tgChatId(to);

  if (config.simulate) {
    console.log(`\n🤖 → ${to}\n${text}\n`);
    return `tg:${chatId}:0`;
  }

  const payload = { chat_id: chatId, text };
  let { status, body } = await tgApi("sendMessage", payload);

  if (!body.ok && (body.error_code ?? status) === 429) {
    const wait = body.parameters?.retry_after ?? 1;
    await new Promise((r) => setTimeout(r, wait * 1000));
    ({ status, body } = await tgApi("sendMessage", payload));
  }

  if (!body.ok || !body.result) {
    const code = body.error_code ?? status;
    const desc = body.description ?? "unknown error";
    console.error(`❌ Telegram send failed: ${code} ${desc}`);
    throw new Error(`Telegram send failed: ${code} ${desc}`);
  }

  return `tg:${chatId}:${body.result.message_id}`;
}

// Quiet confirmation (Telegram's stand-in for blue ticks): 👍 on the user's message.
// Never throws: a failed reaction is only logged.
export async function tgReact(messageId: string): Promise<void> {
  try {
    const { chatId, messageId: mid } = tgMessageRef(messageId);
    const { status, body } = await tgApi("setMessageReaction", {
      chat_id: chatId,
      message_id: mid,
      reaction: [{ type: "emoji", emoji: "👍" }],
    });
    if (!body.ok) {
      console.error(`❌ Telegram reaction failed: ${body.error_code ?? status} ${body.description ?? "unknown error"}`);
    }
  } catch (e) {
    console.error(`❌ Telegram reaction failed: ${(e as Error).message}`);
  }
}
