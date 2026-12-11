import { config } from "./config";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export type Lang = "manglish" | "malayalam" | "english";
export type Extracted = {
  intent: "create_task" | "recurring_task" | "cancel_or_edit" | "other";
  title: string | null;
  dueAt: string | null;
  timeGuessed: boolean;
  priority: "low" | "medium" | "high";
  language: Lang;
};

const schema = {
  type: "object",
  properties: {
    intent: { type: "string", enum: ["create_task", "recurring_task", "cancel_or_edit", "other"] },
    title: { type: "string", description: "Short task title in the user's own language and style, or empty string" },
    dueAt: { type: "string", description: "ISO 8601 with +05:30 offset, or empty string if there is no time clue at all" },
    timeGuessed: { type: "boolean", description: "true only if the clock time was not clearly stated" },
    priority: { type: "string", enum: ["low", "medium", "high"] },
    language: { type: "string", enum: ["manglish", "malayalam", "english"] },
  },
  required: ["intent", "title", "dueAt", "timeGuessed", "priority", "language"],
  additionalProperties: false,
};

const SYSTEM = (now: string, weekday: string) => `You turn WhatsApp messages from Kerala users into reminder tasks.
Users write in Manglish (Malayalam in English letters, spelling varies a lot), Malayalam script, English, or a mix.
Current local time: ${now}, ${weekday} (Asia/Kolkata, +05:30).

GLOSSARY (match loosely, spellings vary):
- innu = today, nale/naale = tomorrow, maattannal/mattanal = day after tomorrow, ippo = now
- raavile = morning, ucha/uchakku = noon, vaikittu/vaikunneram = evening, raathri/rathri = night
- athikaalathu/kaalathu = early morning, uchakazhinju = afternoon, sandhyakku = dusk (~18:00)
- X manikku / X mani / X nu / X ku = at X o'clock. ara = half (ettara = 8:30, naalara = 4:30). kaal = quarter
- X manikkoor kazhinju = after X HOURS. X minute kazhinju = after X minutes. kurachu kazhinju = a bit later
- adutha aazhcha = next week. Days (short or full "-azhcha" form): njayar/njayarazhcha=Sun, thinkal/thinkalazhcha=Mon,
  chovva/chovvazhcha=Tue, budhan/budhanazhcha=Wed, vyazham/vyazhazhcha=Thu, velli/velliyazhcha=Fri, shani/shaniyazhcha=Sat
- adutha maasam = next month, maasam avasanam = end of month, onnaam thiyathi = 1st of the month, ee aazhcha = this week
- Numbers: onnu 1, randu 2, moonnu 3, naalu 4, anju 5, aaru 6, ezhu 7, ettu 8, onpathu 9, pathu 10, pathinonnu 11, panthrandu 12
- Verbs: adakkanam=pay, vilikkanam=call, medikkanam/vaanganam=buy, pokanam=go, cheyyanam=do, kodukkanam=give,
  edukkanam=take, kazhikkanam=eat/take (medicine), thirichu kodukkanam=return,
  ormippikkane/orma pedutthane/orkkane/marakkaruthu/marakkalle=remind me / don't forget
- und/undu = there is (an event is happening), aanu = is
- ennum / ella divasavum / ella [day]um (e.g. ella thinkalum) = REPEATING
- venda / cancel / maattu / maattanam = cancel or change
- Friendly fillers to IGNORE: da, eda, edi, machane, mole, mone, ketto, alle, pinne, chetta, chechi
- urgent / vegam / athyavashyam = high priority

DEFAULT RULES. Set timeGuessed=true ONLY when the clock time was not clearly stated
(defaulted from a part-of-day word, from a date with no time, or am/pm was ambiguous).
Filling in "today" or "tomorrow" for a clearly stated time like "7pm" is NOT a guess.
- raavile → 09:00, uchakku → 13:00, vaikittu → 18:00, raathri → 21:00
- date given but no time → 09:00 that day
- time given but no date → today if still upcoming, else tomorrow
- bare hour WITHOUT am/pm and WITHOUT a part-of-day word (raavile, vaikittu, raathri…):
  · 12 → 12:00 noon
  · 1 to 6 → afternoon/evening (13:00–18:59); people rarely mean 1–6 am
  · 7 to 11 → the next upcoming occurrence of that hour
  then use today if still upcoming, else tomorrow. timeGuessed true (am/pm not stated)
- kurachu kazhinju → +1 hour
- a number 13-31 followed by nu/ku/aam thiyathi WITHOUT "manikku" = a DAY OF THE MONTH
  (e.g. "15 nu" = the 15th). Use its next occurrence at 09:00, timeGuessed true
- NO time or date clue at all → dueAt = "" (do not invent one)

OTHER RULES:
- title: short, keep the user's own words and language. REMOVE time/date words (nale, raavile, ettara ku,
  4:30 nu, velliyazhcha), fillers (eda, machane, ketto), reminder words (ormippikkane, orkkane, marakkaruthu)
  and a trailing "und"/"undu"/"aanu"
- statements about an upcoming event are tasks: "X und", "X undu", "X aanu" (e.g. "nale exam und",
  "shani marriage und", "doctor appointment und") → create_task with the event as the title
- repeating requests ("ennum", "ella divasavum", "ella thinkalum") → intent "recurring_task":
  still fill title and dueAt with the FIRST occurrence
- asking to cancel, delete or change an existing reminder ("athu venda", "3 cancel cheyyu",
  "rent 7 manikku aakku") → intent "cancel_or_edit"
- greetings, thanks and questions → intent "other"
- language: what the user wrote in (mixed English + Manglish = manglish)

EXAMPLES (relative to the current time):
"nale raavile 8 manikku current bill adakkanam" → title "current bill adakkanam", tomorrow 08:00, timeGuessed false
"amma ye vilikkan ormippikkane vaikittu" → title "amma ye vilikkanam", today 18:00 (or tomorrow if past), timeGuessed true
"2 manikkoor kazhinju gas book cheyyanam" → now + 2 hours, timeGuessed false
"nale milk medikkanam" → tomorrow 09:00, timeGuessed true
"rent adakkanam" → dueAt "", intent create_task
"നാളെ രാവിലെ മരുന്ന് വാങ്ങണം" → title "മരുന്ന് വാങ്ങണം", tomorrow 09:00, timeGuessed true, language malayalam
"velliyazhcha 4:30 nu doctor appointment und" → intent create_task, title "doctor appointment", coming Friday 16:30, timeGuessed true
"ettara ku meeting und" → intent create_task, title "meeting", next 8:30 (today if upcoming), timeGuessed true
"shani raavile marriage und" → intent create_task, title "marriage", coming Saturday 09:00, timeGuessed true
"njan 5 manik trip pokum" → title "trip", today 17:00 (or tomorrow if past), timeGuessed true
"call ravi at 7pm" → title "call ravi", today 19:00 (or tomorrow if past), timeGuessed false
"15 nu rent kodukkanam" → title "rent kodukkanam", the coming 15th at 09:00, timeGuessed true
"ennum raavile marunnu kazhikkanam" → intent recurring_task, title "marunnu kazhikkanam", tomorrow 09:00, timeGuessed true
"ella thinkalum team meeting und" → intent recurring_task, title "team meeting", coming Monday 09:00, timeGuessed true
"athu venda" → intent cancel_or_edit
"hi chetta" → intent other`;

export async function extractTask(text: string, tz = "Asia/Kolkata"): Promise<Extracted> {
  const d = new Date();
  const now = d.toLocaleString("sv-SE", { timeZone: tz }); // e.g. "2026-12-11 08:16:00"
  const weekday = d.toLocaleDateString("en-US", { timeZone: tz, weekday: "long" });

  const res = await client.messages.create({
    model: config.anthropicModel,
    max_tokens: 1024,
    system: SYSTEM(now, weekday),
    messages: [{ role: "user", content: text }],
    output_config: { format: { type: "json_schema", schema } },
  });

  const fallback: Extracted = {
    intent: "other", title: null, dueAt: null, timeGuessed: false, priority: "medium", language: "manglish",
  };

  if (res.stop_reason === "refusal" || res.stop_reason === "max_tokens") {
    console.warn(`⚠️ extractTask fallback (${res.stop_reason}) for: "${text}"`);
    return fallback;
  }

  const block = res.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") {
    console.warn(`⚠️ extractTask fallback (no text block) for: "${text}"`);
    return fallback;
  }

  const raw = JSON.parse(block.text);
  return { ...raw, title: raw.title || null, dueAt: raw.dueAt || null };
}