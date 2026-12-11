import { config } from "./config";
import { sql } from "./db";
import { sendText, sendTemplate } from "./whatsapp";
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

  for (const r of due) {
    try {
      const remindAt = new Date(r.remind_at);
      const isLate = Date.now() - remindAt.getTime() > LATE_AFTER_MS;
      const body = isLate
        ? M.lateReminder(r.lang, r.task_id, r.title, fmt(remindAt, r.lang))
        : M.reminder(r.lang, r.task_id, r.title);

      const inWindow = Date.now() - new Date(r.last_inbound_at).getTime() < 24 * 3600_000;
      if (inWindow || !config.reminderTemplate) {
        await sendText(r.wa_id, body);
      } else {
        await sendTemplate(r.wa_id, config.reminderTemplate, r.title);
      }
    } catch (e) {
      console.error("send failed", r.id, e);
      await sql`update reminders set sent_at = null where id = ${r.id}`; // retry next run
    }
  }
  return due.length;
}