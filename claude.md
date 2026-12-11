Create a CLAUDE.md in the project root describing this project, so future sessions understand it:
- PinneCheyyam: WhatsApp reminder bot for Kerala users (Manglish / Malayalam / English).
- Stack: Bun + Hono, Supabase Postgres (postgres package), Anthropic SDK (Claude Haiku, structured JSON output),
  WhatsApp Cloud API, cron-job.org calling POST /cron/reminders every minute.
- Files: index.ts (routes), bot.ts (handleMessage), extract.ts (Claude extraction + Manglish prompt),
  messages.ts (reply templates), reminders.ts (send due reminders once, FOR UPDATE SKIP LOCKED),
  whatsapp.ts (send API, SIMULATE=1 prints to terminal), sim.ts (terminal simulator), db.ts.
- Tables: users, tasks, reminders (describe columns from the code).
- Commands: bun run dev, bun run sim, bun run test:ml.
- Rules: never print or commit secrets from .env; times stored in UTC, shown in Asia/Kolkata;
  don't change the extraction prompt or reply wording without running bun run test:ml.