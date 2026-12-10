import type { Lang } from "./extract";

export const fmt = (d: Date, lang: Lang) =>
  d.toLocaleString(lang === "malayalam" ? "ml-IN" : "en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short", day: "numeric", month: "short",
    hour: "numeric", minute: "2-digit",
  });

export const M = {
  saved: (lang: Lang, id: number, title: string, when: string, guessed: boolean) => ({
    manglish: `✅ Sheri! #${id} ${title}\n⏰ ${when}${guessed ? `\n(Time correct aayi paranjillallo, athukondu ingane vechu. Maattanamenkil puthiya time ayakku)` : ""}`,
    malayalam: `✅ ശരി! #${id} ${title}\n⏰ ${when}${guessed ? `\n(സമയം കൃത്യമായി പറയാത്തതുകൊണ്ട് ഇങ്ങനെ വെച്ചു. മാറ്റണമെങ്കിൽ പുതിയ സമയം അയക്കൂ)` : ""}`,
    english: `✅ Saved #${id} ${title}\n⏰ ${when}${guessed ? `\n(You didn't give an exact time, so I picked this. Send a new time to change it)` : ""}`,
  })[lang],

  askTime: (lang: Lang, title: string) => ({
    manglish: `"${title}" eppo ormippikkanam? 🙂\n(eg: nale raavile, 6 manikku, 2 manikkoor kazhinju)`,
    malayalam: `"${title}" എപ്പോൾ ഓർമിപ്പിക്കണം? 🙂\n(ഉദാ: നാളെ രാവിലെ, 6 മണിക്ക്)`,
    english: `When should I remind you about "${title}"? 🙂\n(e.g. tomorrow morning, 6pm, in 2 hours)`,
  })[lang],

  help: (lang: Lang) => ({
    manglish: `Enthenkilum ormippikkanamenkil ingane ayakku:\n"nale raavile 8 manikku current bill adakkanam"\n\n📋 ellam: tasks kaanan\n✔️ kazhinju 12: task theernnu`,
    malayalam: `ഇങ്ങനെ അയക്കൂ:\n"നാളെ രാവിലെ 8 മണിക്ക് കറന്റ് ബിൽ അടക്കണം"\n\n📋 ellam: ടാസ്കുകൾ കാണാൻ\n✔️ kazhinju 12: ടാസ്ക് തീർന്നു`,
    english: `Send me something like:\n"pay electricity bill tomorrow 8am"\n\n📋 list: see tasks\n✔️ done 12: mark finished`,
  })[lang],

  reminder: (lang: Lang, id: number, title: string) => ({
    manglish: `⏰ Ormippikkunnu: ${title}\nKazhinjal "kazhinju ${id}" ennu ayakku`,
    malayalam: `⏰ ഓർമ്മപ്പെടുത്തൽ: ${title}\nകഴിഞ്ഞാൽ "kazhinju ${id}" എന്ന് അയക്കൂ`,
    english: `⏰ Reminder: ${title}\nReply "done ${id}" when finished`,
  })[lang],
};