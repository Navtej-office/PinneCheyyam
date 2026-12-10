import { extractTask } from "../src/extract";

const cases = [
  // more time-of-day words
  "nale athikaalathu 5 manikku train und",
  "uchakazhinju 3 manikku bank il pokanam",
  "sandhyakku vilakku kathikkanam",
  // dates & months
  "15 nu rent kodukkanam",
  "adutha maasam onnaam thiyathi insurance adakkanam",
  // slang & fillers
  "eda nale raavile gym il pokan orkkane ketto",
  "machane 7 manikku match und marakkaruthu",
  // verbs & number formats
  "raathri 8.30 nu marunnu kazhikkanam",
  "nale book thirichu kodukkanam",
  // things v1 can't do: watch what happens
  "ennum raavile marunnu kazhikkanam",
  "ella thinkalum team meeting und",
  "athu venda",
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