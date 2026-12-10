import { extractTask } from "../src/extract";

const cases = [
  "nale exam und",
  "shaniyazhcha raavile marriage und",
  "remind me to call amma at 6pm",
  "nale raavile 8 manikku current bill adakkanam",
  "amma ye vilikkan ormippikkane vaikittu",
  "velliyazhcha 4:30 nu doctor appointment und",
  "2 manikkoor kazhinju gas book cheyyanam",
  "ettara ku meeting und",
  "nale milk medikkanam",
  "rent adakkanam",
  "urgent aanu innu raathri assignment submit cheyyanam",
  "maattannal uchakku bank il pokanam",
  "നാളെ രാവിലെ മരുന്ന് വാങ്ങണം",
  "call ravi at 7pm",
  "hi chetta",
  "kurachu kazhinju fan off aakkan ormippikkane",
  "adutha thinkal license renew cheyyanam",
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