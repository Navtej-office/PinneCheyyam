import { sendText,markRead } from "./whatsapp";
import { config } from "./config";
import { sql } from "./db";
import { extractTask, type Lang } from "./extract";
import { M, fmt } from "./messages";


const LIST_RE = /^(list|ellam|tasks?|enthokke(\s*und[oa]?)?|ലിസ്റ്റ്|എല്ലാം)\??$/i;
const DONE_RE = /^(done|kazhinju|kazhinjhu|cheythu|theernnu|കഴിഞ്ഞു)\s*#?(\d+)$/i;
const HELP_RE = /^(help|hi|hello|hai|enthokke cheyyam|സഹായം)\b/i;
const PENDING_TTL_MS = 10 * 60_000; // follow-up must come within 10 minutes

// Today's date in India, e.g. "2026-12-11"
const todayIST = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });

export async function handleMessage(msg: any) {
  const from: string = msg.from;

  // 1. Create or update the user
  const [user] = await sql`
    insert into users (wa_id) values (${from})
    on conflict (wa_id) do update set last_inbound_at = now()
    returning id, lang, pending_text, pending_at, trial_ends_at, paid_until, paywall_sent_on`;
  let lang: Lang = user.lang;

  // 2. Access check: trial still running, or paid and not expired
  const now = new Date();
  const inTrial = new Date(user.trial_ends_at) > now;
  const isPaid = user.paid_until && new Date(user.paid_until) > now;
  if (!inTrial && !isPaid) {
    // At most one "trial over" message per day; otherwise stay silent (costs nothing)
    if (user.paywall_sent_on !== todayIST()) {
      await sql`update users set paywall_sent_on = ${todayIST()} where id = ${user.id}`;
      return sendText(from, M.paywall(lang, config.paymentLink));
    }
    return;
  }

  if (msg.type !== "text") {
    return sendText(from, "Ippo text mathram 🙏 Voice note udane varum!");
  }
  const text: string = msg.text.body.trim();

  // 3a. Command: list open tasks (free: no Claude)
  if (LIST_RE.test(text)) {
    const tasks = await sql`
      select id, title, due_at from tasks
      where user_id = ${user.id} and status = 'open'
      order by due_at limit 10`;
    return sendText(from, tasks.length
      ? tasks.map((t) => `#${t.id} ${t.title} · ${fmt(new Date(t.due_at), lang)}`).join("\n")
      : lang === "english" ? "No open tasks 🎉" : "Onnum illa 🎉");
  }

  // 3b. Command: mark done (free: no Claude)
   const done = text.match(DONE_RE);
  if (done) {
    const r = await sql`
      update tasks set status = 'done'
      where id = ${Number(done[2])} and user_id = ${user.id}
      returning title`;
    if (!r.length) return sendText(from, "Aa task kandilla 🤔"); // always tell them if it failed

    await markRead(msg.id).catch(() => {}); // blue ticks ✓✓ as confirmation

    const [{ done_acks }] = await sql`
      update users set done_acks = done_acks + 1 where id = ${user.id} returning done_acks`;
    if (done_acks <= 3) return sendText(from, `✔️ ${r[0].title}`); // first 3 times: full reply
    return; // after that: blue ticks are enough, no paid message
  }

  // 4. Daily cap, checked BEFORE Claude so it never costs us a Claude call
  const [{ count }] = await sql`
    select count(*)::int as count from tasks
    where user_id = ${user.id}
      and created_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')`;
  if (count >= config.dailyTaskLimit) {
    return sendText(from, M.capReached(lang, config.dailyTaskLimit));
  }

  // 5. Merge with a recent half-finished task ("rent adakkanam" → "vaikittu")
  const hasPending =
    user.pending_text && Date.now() - new Date(user.pending_at).getTime() < PENDING_TTL_MS;
  const input = hasPending ? `${user.pending_text} ${text}` : text;

  // 6. Extract with Claude
  const t = await extractTask(input);
  lang = t.language;
  await sql`update users set lang = ${lang} where id = ${user.id}`;

  if (t.intent === "cancel_or_edit") {
    return sendText(from, M.cancelHelp(lang));
  }

  const isTask = t.intent === "create_task" || t.intent === "recurring_task";
  if ((!isTask || !t.title) && (HELP_RE.test(text) || !hasPending)) {
    return sendText(from, M.help(lang));
  }

  // 7. Validate the date. Never trust the LLM blindly.
  const due = t.dueAt ? new Date(t.dueAt) : null;
  due?.setSeconds(0, 0); 
  if (!t.title || !due || isNaN(due.getTime()) || due <= new Date()) {
    await sql`update users set pending_text = ${input}, pending_at = now() where id = ${user.id}`;
    return sendText(from, M.askTime(lang, t.title ?? text));
  }

  // 8. Save task (with the original message) + reminder
  const rows = await sql`
    insert into tasks (user_id, source_message_id, title, description, due_at, priority)
    values (${user.id}, ${msg.id}, ${t.title}, ${input}, ${due}, ${t.priority})
    on conflict (source_message_id) do nothing
    returning id`;
  if (rows.length === 0) return; // duplicate delivery, already handled

  await sql`insert into reminders (task_id, remind_at) values (${rows[0].id}, ${due})`;
  await sql`update users set pending_text = null, pending_at = null where id = ${user.id}`;

  const note = t.intent === "recurring_task" ? M.recurringNote(lang) : "";
  await sendText(from, M.saved(lang, rows[0].id, t.title, fmt(due, lang), t.timeGuessed) + note);
}