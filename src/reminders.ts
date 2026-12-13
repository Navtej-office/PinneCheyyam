import { config } from "./config";
import { sql } from "./db";
import { sendText, sendTemplate } from "./whatsapp";
import { isTg } from "./telegram";
import { M, fmt } from "./messages";

const LATE_AFTER_MS = 60 * 60_000; // more than 1 hour late → say so

export async function runReminders() {
  const due = await sql`
    update reminders r set sent_at = now()
    from tasks t, users u
    where r.id in (
      select r2.id from reminders r2
      join tasks t2 on t2.id = r2.task_id
      where r2.sent_at is null and r2.remind_at <= now() and t2.status = 'open'
      order by r2.remind_at
      limit 50
      for update of r2 skip locked
    )
    and t.id = r.task_id and u.id = t.user_id
    returning r.id, r.remind_at, t.id as task_id, t.title, u.wa_id, u.lang, u.last_inbound_at`;

  // Group by user: one message per user per run
  const byUser = new Map<string, any[]>();
  for (const r of due) {
    const list = byUser.get(r.wa_id) ?? [];
    list.push(r);
    byUser.set(r.wa_id, list);
  }

  for (const [waId, items] of byUser) {
    const first = items[0];
    const lateWhen = (i: any) => {
      const at = new Date(i.remind_at);
      return Date.now() - at.getTime() > LATE_AFTER_MS ? fmt(at, i.lang) : null;
    };

    try {
      // Telegram has no 24h window: tg: users always get the full reminder text
      const inWindow =
        isTg(waId) || Date.now() - new Date(first.last_inbound_at).getTime() < 24 * 3600_000;

      if (inWindow || !config.reminderTemplate) {
        let body: string;
        if (items.length === 1) {
          const lw = lateWhen(first);
          body = lw
            ? M.lateReminder(first.lang, first.task_id, first.title, lw)
            : M.reminder(first.lang, first.task_id, first.title);
        } else {
          body = M.reminderGroup(
            first.lang,
            items.map((i) => ({ id: i.task_id, title: i.title, lateWhen: lateWhen(i) }))
          );
        }
        await sendText(waId, body);
      } else {
        // Templates can't contain line breaks, so join titles with commas
        const titles = items.map((i) => i.title).join(", ").slice(0, 900);
        await sendTemplate(waId, config.reminderTemplate, titles);
      }
    } catch (e) {
      console.error("send failed", waId, e);
      const ids = items.map((i) => i.id);
      await sql`update reminders set sent_at = null where id in ${sql(ids)}`; // retry next run
    }
  }

  return due.length;
}