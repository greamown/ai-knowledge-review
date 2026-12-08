// Interview question bank: interview/questions.zh.md (source of truth) and interview/questions.en.md
// become notes and quiz items on the topic page named by each question's meta line.
// The file format, and how to add a question, is described at the top of interview/questions.zh.md.
var Interview = (() => {
  const FLOW = /^(圖示|Diagram)$/, QUIZ = /^(測驗|Quiz)$/, SUMMARY = /^(一句話結論|One-line answer)$/;
  const OPTION = /^- \[( |x)\] (.+)$/i;

  /** Splits a bank into {Q01: {key, title, meta, sections:[{heading, body}]}}. */
  function parse(md) {
    const out = {};
    for (const block of (md || "").replace(/\r/g, "").split(/^## /m).slice(1)) {
      const head = block.match(/^(Q\d+)\.\s*(.+)/);
      if (!head) continue;
      const [intro, ...parts] = block.slice(head[0].length).split(/^### /m);
      const meta = {};
      for (const [, key, value] of intro.matchAll(/(頁面|章節|編號|page|chapter|id)[：:]\s*([\w-]+)/gi)) meta[{頁面:"page", 章節:"chapter", 編號:"id"}[key] || key.toLowerCase()] = value;
      const sections = parts.map(part => {
        const [heading, ...body] = part.split("\n");
        return {heading: heading.trim(), body: body.join("\n").replace(/\n-{3,}\s*$/, "").trim()};
      });
      out[head[1]] = {key: head[1], title: head[2].trim(), meta, sections};
    }
    return out;
  }

  // One language of one question: note fields and, when it has a well-formed quiz section, the quiz item.
  function side(q, separator) {
    // The diagram stays in place among the sections and carries its steps; the quiz becomes a separate item.
    const all = q.sections.filter(s => !QUIZ.test(s.heading))
      .map(s => FLOW.test(s.heading) ? {...s, steps: s.body.split("→").map(step => step.trim()).filter(Boolean)} : s);
    const sections = all.filter(s => !s.steps), flow = all.find(s => s.steps);
    const note = {
      title: q.key + separator + q.title, sections: all,
      answer: sections.map(s => s.heading + "\n" + s.body).join("\n\n"), // search text and plain fallback
      flows: flow ? [{steps: flow.steps}] : []
    };
    const lines = q.sections.find(s => QUIZ.test(s.heading))?.body.split("\n") || [];
    const options = lines.map(line => line.trim().match(OPTION)).filter(Boolean);
    const quiz = options.length >= 2 && options.filter(m => m[1] !== " ").length === 1 ? {
      prompt: lines.filter(line => !OPTION.test(line.trim())).join(" ").trim(),
      options: options.map(m => m[2].trim()),
      correct: options.findIndex(m => m[1] !== " "),
      explain: (sections.find(s => SUMMARY.test(s.heading)) || sections[0])?.body || ""
    } : null;
    return {note, quiz};
  }

  /** Notes and quiz items for one topic page; English falls back to Chinese for a question not yet translated. */
  function build(zhMd, enMd, page) {
    const english = parse(enMd), questions = [], quiz = [];
    for (const q of Object.values(parse(zhMd))) {
      if (q.meta.page !== page) continue;
      // ponytail: a question without 編號 gets 1000 + its number, clear of every seed id; saved progress is keyed by it.
      const id = Number(q.meta.id) || 1000 + Number(q.key.slice(1));
      const zh = side(q, "｜"), en = side(english[q.key] || q, " | ");
      questions.push({id, interviewId: q.key, topic: Number(q.meta.chapter) || 0, ...zh.note, en: en.note});
      if (zh.quiz) quiz.push({id, ...zh.quiz, en: en.quiz || zh.quiz});
    }
    return {questions, quiz};
  }

  // no-cache revalidates with the server, so an edit shows up as soon as GitHub Pages has deployed it.
  async function fetchBank(base) {
    const get = name => fetch(base + name, {cache: "no-cache"}).then(r => r.ok ? r.text() : "", () => "");
    return Promise.all([get("questions.zh.md"), get("questions.en.md")]);
  }

  /** Merges the bank into script#seed, then runs study.js. Without the bank (offline, file://) the page still works. */
  async function start(page, base = "../") {
    const seed = document.getElementById("seed"), data = JSON.parse(seed.textContent);
    const extra = build(...await fetchBank(base + "interview/"), page);
    const ids = new Set(extra.questions.map(q => q.id));
    data.questions = [...data.questions.filter(q => !ids.has(q.id)), ...extra.questions];
    data.quiz = [...data.quiz.filter(q => !ids.has(q.id)), ...extra.quiz];
    seed.textContent = JSON.stringify(data);
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = base + "shared/study.js"; script.onload = resolve; script.onerror = reject;
      document.body.append(script);
    });
  }

  return {parse, build, fetchBank, start};
})();
if (typeof module === "object") module.exports = Interview;
