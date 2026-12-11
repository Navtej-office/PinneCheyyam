import { extractTask } from "../src/extract";

const cases = [
  // more time-of-day words
    "njan 5 manik trip pokum",
  "12 nu ninne pick cheyyam",
  "3 manikku meeting und",
];

for (const c of cases) {
  const r = await extractTask(c);
  const when = r.dueAt
    ? new Date(r.dueAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short",
        hour: "numeric", minute: "2-digit",
      })
    : "— ask user";
  console.log(
    `${c}\n  → [${r.intent} / ${r.language} / ${r.priority}] "${r.title ?? "-"}" @ ${when}${r.timeGuessed ? "  (guessed)" : ""}\n`
  );
}