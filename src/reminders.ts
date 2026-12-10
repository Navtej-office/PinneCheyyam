import { sql } from "./db";
import { sendText, sendTemplate } from "./whatsapp";
import { M } from "./messages";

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
    returning r.id, t.id as task_id, t.title, u.wa_id, u.lang, u.last_inbound_at`;

  for (const r of due) {
    try {
      const inWindow = Date.now() - new Date(r.last_inbound_at).getTime() < 24 * 3600_000;
      if (inWindow || !process.env.REMINDER_TEMPLATE) {
        await sendText(r.wa_id, M.reminder(r.lang, r.task_id, r.title));
      } else {
        await sendTemplate(r.wa_id, process.env.REMINDER_TEMPLATE, r.title);
      }
    } catch (e) {
      console.error("send failed", r.id, e);
      await sql`update reminders set sent_at = null where id = ${r.id}`; // retry next run
    }
  }
  return due.length;
}