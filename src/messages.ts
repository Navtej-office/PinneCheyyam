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

  recurringNote: (lang: Lang) => ({
    manglish: `\n🔁 Ennum/aazhchathorum ulla reminder ippo pattilla, athukondu aadyathe onnu mathram vechu. Udane varum! 🙏`,
    malayalam: `\n🔁 ആവർത്തിക്കുന്ന റിമൈൻഡർ ഇപ്പോൾ ഇല്ല, ആദ്യത്തേത് മാത്രം വെച്ചു. ഉടൻ വരും! 🙏`,
    english: `\n🔁 Repeating reminders aren't supported yet, so I set just the first one. Coming soon! 🙏`,
  })[lang],

  cancelHelp: (lang: Lang) => ({
    manglish: `Task theerkkan: "kazhinju 3" ennu ayakku 👍\nPuthiya time venamenkil task veendum puthiya time-ode ayakku.\n📋 "ellam" ayachal number kaanam`,
    malayalam: `ടാസ്ക് മാറ്റാൻ: "kazhinju 3" എന്ന് അയക്കൂ 👍\nപുതിയ സമയം വേണമെങ്കിൽ ടാസ്ക് പുതിയ സമയത്തോടെ വീണ്ടും അയക്കൂ.\n📋 "ellam" അയച്ചാൽ നമ്പർ കാണാം`,
    english: `To remove a task send "done 3" 👍\nTo change the time, send the task again with the new time.\n📋 Send "list" to see task numbers`,
  })[lang],

    paywall: (lang: Lang, link: string) => ({
    manglish: `Ningalude free trial kazhinju 🙏\nThudaranamenkil ₹99/maasam: ${link}\nPay cheythaal udane thudangum!`,
    malayalam: `നിങ്ങളുടെ ഫ്രീ ട്രയൽ കഴിഞ്ഞു 🙏\nതുടരാൻ ₹99/മാസം: ${link}`,
    english: `Your free trial has ended 🙏\nContinue for ₹99/month: ${link}`,
  })[lang],

  capReached: (lang: Lang, limit: number) => ({
    manglish: `Innathe ${limit} task limit kazhinju 🙏 Nale veendum ayakkam!`,
    malayalam: `ഇന്നത്തെ ${limit} ടാസ്ക് പരിധി കഴിഞ്ഞു 🙏 നാളെ വീണ്ടും അയക്കൂ!`,
    english: `You've reached today's limit of ${limit} tasks 🙏 Try again tomorrow!`,
  })[lang],

  lateReminder: (lang: Lang, id: number, title: string, when: string) => ({
    manglish: `⏰ (Vaiki poyi, kshamikkane 🙏) Ormippikkunnu: ${title}\n${when}-nu aayirunnu. Kazhinjal "kazhinju ${id}" ennu ayakku`,
    malayalam: `⏰ (വൈകിപ്പോയി, ക്ഷമിക്കണേ 🙏) ഓർമ്മപ്പെടുത്തൽ: ${title}\n${when}-ന് ആയിരുന്നു. കഴിഞ്ഞാൽ "kazhinju ${id}" എന്ന് അയക്കൂ`,
    english: `⏰ (Sorry, this is late 🙏) Reminder: ${title}\nIt was for ${when}. Reply "done ${id}" when finished`,
  })[lang],

    reminderGroup: (lang: Lang, items: { id: number; title: string; lateWhen: string | null }[]) => {
    const late = { manglish: "vaiki", malayalam: "വൈകി", english: "late" }[lang];
    const lines = items
      .map((i) => `• #${i.id} ${i.title}${i.lateWhen ? ` (${late}: ${i.lateWhen})` : ""}`)
      .join("\n");
    return {
      manglish: `⏰ Ormippikkunnu:\n${lines}\nKazhinjal "kazhinju <number>" ennu ayakku`,
      malayalam: `⏰ ഓർമ്മപ്പെടുത്തൽ:\n${lines}\nകഴിഞ്ഞാൽ "kazhinju <നമ്പർ>" എന്ന് അയക്കൂ`,
      english: `⏰ Reminders:\n${lines}\nReply "done <number>" when finished`,
    }[lang];
  },
};