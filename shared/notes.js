// All study content lives in Markdown and is read when a topic page opens:
//   content/<topic>.zh.md, content/<topic>.en.md   that topic's notes, headed "## <id>. <title>"
//   interview/questions.zh.md, questions.en.md      interview questions for every topic, headed "## Q07. <title>"
// The Chinese file is the source of truth (chapter, ID, legacy key); the English file only adds English text.
// The format, and how to add a note, is described at the top of each Chinese file.
var Notes = (() => {
  const FLOW = /^(圖示|Diagram)$/, QUIZ = /^(測驗|Quiz)$/, SUMMARY = /^(一句話結論|One-line answer)$/;
  const SOURCES = /^(延伸閱讀|Further reading)$/;
  const OPTION = /^- \[( |x)\] (.+)$/i, LINK = /^- \[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/;

  /** Splits a file into {key: {key, title, meta, sections:[{heading, body}]}}; key is "Q07" or "12". */
  function parse(md) {
    const out = {};
    for (const block of (md || "").replace(/\r/g, "").split(/^## /m).slice(1)) {
      const head = block.match(/^(Q?\d+)\.\s*(.+)/);
      if (!head) continue;
      const [intro, ...parts] = block.slice(head[0].length).split(/^### /m);
      const meta = {};
      for (const [, key, value] of intro.matchAll(/(頁面|章節|編號)：\s*([\w-]+)/g)) meta[{頁面:"page", 章節:"chapter", 編號:"id"}[key]] = value;
      const legacy = intro.match(/^舊鍵：(.+)$/m); // whole line: older Agent progress keys contain spaces and punctuation
      if (legacy) meta.legacyKey = legacy[1].trim();
      const sections = parts.map(part => {
        const [heading, ...body] = part.split("\n");
        return {heading: heading.trim(), body: body.join("\n").replace(/\n-{3,}\s*$/, "").trim()};
      });
      out[head[1]] = {key: head[1], title: head[2].trim(), meta, sections};
    }
    return out;
  }

  // "圖示" lines with → are flows; a line without → captions the flow after it.
  function flows(body) {
    const out = [];
    let caption;
    for (const line of body.split("\n").map(l => l.trim()).filter(Boolean)) {
      if (!line.includes("→")) { caption = line; continue; }
      out.push({...(caption ? {caption} : {}), steps: line.split("→").map(step => step.trim()).filter(Boolean)});
      caption = undefined;
    }
    return out;
  }

  // One language of one note: note fields and, when it has a well-formed quiz section, the quiz item.
  function side(q, title) {
    const all = q.sections.filter(s => !QUIZ.test(s.heading) && !SOURCES.test(s.heading))
      .map(s => FLOW.test(s.heading) ? {...s, flows: flows(s.body)} : s);
    const text = all.filter(s => !s.flows);
    const sources = (q.sections.find(s => SOURCES.test(s.heading))?.body.split("\n") || [])
      .map(line => line.trim().match(LINK)).filter(Boolean).map(([, title, url]) => ({title, url}));
    const note = {
      title, sections: all,
      answer: text.map(s => s.heading + "\n" + s.body).join("\n\n"), // search text and plain fallback
      flows: all.find(s => s.flows)?.flows || [],
      ...(sources.length ? {sources} : {})
    };
    const lines = q.sections.find(s => QUIZ.test(s.heading))?.body.split("\n") || [];
    const options = lines.map(line => line.trim().match(OPTION)).filter(Boolean);
    const quiz = options.length >= 2 && options.filter(m => m[1] !== " ").length === 1 ? {
      prompt: lines.filter(line => !OPTION.test(line.trim())).join(" ").trim(),
      options: options.map(m => m[2].trim()),
      correct: options.findIndex(m => m[1] !== " "),
      explain: (text.find(s => SUMMARY.test(s.heading)) || text[0])?.body || ""
    } : null;
    return {note, quiz};
  }

  /**
   * Notes and quiz items from one pair of files. With `page`, only interview questions whose 頁面 names it.
   * English falls back to Chinese for a note not yet translated.
   */
  function build(zhMd, enMd, page) {
    const english = parse(enMd), questions = [], quiz = [];
    for (const q of Object.values(parse(zhMd))) {
      const interview = q.key.startsWith("Q");
      if (interview && q.meta.page !== page) continue;
      // ponytail: an interview question without 編號 gets 1000 + its number, clear of every topic note id.
      const id = interview ? Number(q.meta.id) || 1000 + Number(q.key.slice(1)) : Number(q.key);
      const e = english[q.key] || q;
      const zh = side(q, interview ? q.key + "｜" + q.title : q.title), en = side(e, interview ? q.key + " | " + e.title : e.title);
      questions.push({id, ...(interview ? {interviewId: q.key} : {}), ...(q.meta.legacyKey ? {legacyKey: q.meta.legacyKey} : {}),
        topic: Number(q.meta.chapter) || 0, ...zh.note, en: en.note});
      if (zh.quiz) quiz.push({id, ...zh.quiz, en: en.quiz || zh.quiz});
    }
    return {questions, quiz};
  }

  /** The page's settings plus its notes, then its interview questions: what study.js reads from script#seed. */
  function merge(data, page, [notesZh, notesEn, bankZh, bankEn]) {
    const own = build(notesZh, notesEn), bank = build(bankZh, bankEn, page);
    return {...data, questions: [...own.questions, ...bank.questions], quiz: [...own.quiz, ...bank.quiz]};
  }

  // no-cache revalidates with the server, so an edit shows up as soon as GitHub Pages has deployed it.
  function fetchAll(page, base = "../") {
    const get = path => fetch(base + path, {cache: "no-cache"}).then(r => { if (!r.ok) throw Error(path + ": " + r.status); return r.text(); });
    return Promise.all([`content/${page}.zh.md`, `content/${page}.en.md`, "interview/questions.zh.md", "interview/questions.en.md"].map(get));
  }

  /**
   * Loads the notes into script#seed, then runs study.js. If they can't load, study.js doesn't run:
   * a page without its notes would drop their saved progress on the next save and sync that loss.
   */
  async function start(page, base = "../") {
    const seed = document.getElementById("seed");
    try {
      seed.textContent = JSON.stringify(merge(JSON.parse(seed.textContent), page, await fetchAll(page, base)));
    } catch (error) {
      document.getElementById("questionList").textContent = "內容載入失敗，請重新整理頁面。 Couldn't load the notes. Please reload the page.";
      throw error;
    }
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = base + "shared/study.js"; script.onload = resolve; script.onerror = reject;
      document.body.append(script);
    });
  }

  return {parse, build, merge, fetchAll, start};
})();
if (typeof module === "object") module.exports = Notes;
