const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Interview = require('../shared/interview.js');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const zh = read('interview/questions.zh.md'), en = read('interview/questions.en.md');
const PAGES = ['genai', 'agent', 'vla'];
const seedOf = page => read(`${page}/index.html`).match(/<script id="seed" type="application\/json">([\s\S]*?)<\/script>/)[1];
const bank = page => Interview.build(zh, en, page);
// Saved progress is keyed by these IDs (Q01 → 86 …); changing one loses that question's progress.
const expected = [86,87,88,24,26,28,89,90,98,99,100,101,102,103,104,105,106,28,29,30,30,31,107,108,109,31,32,110,111,32,112];
const SECTIONS = {
  zh: {headings: ['問題', '名詞白話', '一句話結論', '逐步推導', '圖示', '面試官想聽什麼', '常見錯誤', '追問', '延伸深挖', '量測與驗收'], ask: '**問：**', answer: '**答：**'},
  en: {headings: ['Question', 'Key terms', 'One-line answer', 'Step by step', 'Diagram', 'What the interviewer listens for', 'Common mistakes', 'Follow-up', 'Going deeper', 'Measure and accept'], ask: '**Q:**', answer: '**A:**'}
};

test('Q01–Q31 keep their pages and progress IDs, with every section in both languages', () => {
  const notes = PAGES.flatMap(page => bank(page).questions.map(q => ({...q, page})));
  assert.equal(notes.length, 31);
  for (let i = 1; i <= 31; i++) {
    const key = `Q${String(i).padStart(2, '0')}`, q = notes.find(n => n.interviewId === key);
    assert.ok(q, `${key}: missing`);
    assert.ok(q.topic < JSON.parse(seedOf(q.page)).site.copy.zh.labels.length, `${key}: no such chapter`);
    assert.equal(q.id, expected[i - 1], `${key}: progress ID changed`);
    for (const [lang, fields] of [['zh', q], ['en', q.en]]) {
      const {headings, ask, answer} = SECTIONS[lang];
      assert.deepEqual(fields.sections.map(s => s.heading), headings, `${key} ${lang}: sections`);
      for (const s of fields.sections) assert.ok(s.body.length > 10, `${key} ${lang}: empty ${s.heading}`);
      // Follow-up and going-deeper sections alternate question and answer paragraphs, so no question is left unanswered.
      for (const [heading, min] of [[headings[7], 1], [headings[8], 2]]) {
        const paragraphs = fields.sections.find(s => s.heading === heading).body.split(/\n\s*\n/);
        assert.ok(paragraphs.length >= min * 2 && paragraphs.length % 2 === 0, `${key} ${lang}: ${heading} needs question/answer pairs`);
        paragraphs.forEach((p, n) => assert.ok(p.startsWith(n % 2 ? answer : ask), `${key} ${lang}: ${heading} paragraph ${n + 1}`));
      }
      assert.ok(fields.flows[0]?.steps.length >= 3, `${key} ${lang}: diagram`);
    }
    assert.equal(q.en.flows[0].steps.length, q.flows[0].steps.length, `${key}: diagram steps differ between languages`);
    assert.doesNotMatch(JSON.stringify(q.en), /[　-〿㐀-鿿＀-￯]/, `${key}: untranslated English`);
  }
});

test('each interview note has a practice question with one correct answer in both languages', () => {
  for (const page of PAGES) {
    const {questions, quiz} = bank(page);
    for (const q of questions) {
      const item = quiz.find(x => x.id === q.id);
      assert.ok(item, `${q.interviewId}: missing practice question`);
      for (const [fields, note] of [[item, q], [item.en, q.en]]) {
        assert.ok(fields.prompt.trim());
        assert.equal(fields.options.length, 4);
        assert.equal(new Set(fields.options).size, 4);
        assert.ok(fields.correct >= 0 && fields.correct < 4);
        assert.equal(fields.explain, note.sections[2].body, `${q.interviewId}: feedback is the one-line answer`);
        assert.doesNotMatch(fields.explain, /\*\*|`/, `${q.interviewId}: the one-line answer is shown as plain text`);
      }
      assert.equal(item.en.correct, item.correct, `${q.interviewId}: correct option differs between languages`);
    }
  }
});

test('the bank is the only source of interview notes and its IDs never collide with seed notes', () => {
  for (const page of PAGES) {
    const seed = JSON.parse(seedOf(page)), ids = new Set(seed.questions.map(q => q.id));
    assert.ok(!seed.questions.some(q => q.interviewId), `${page}: interview note left in the seed`);
    for (const q of bank(page).questions) assert.ok(!ids.has(q.id), `${page}: ${q.interviewId} reuses seed id ${q.id}`);
    const html = read(`${page}/index.html`);
    assert.match(html, new RegExp(`await Interview\\.start\\("${page}"\\)`));
    assert.doesNotMatch(html, /<script src="\.\.\/shared\/study\.js">/, `${page}: study.js must run after the bank loads`);
  }
});

test('a question without 編號 gets 1000 + its number, and English falls back to Chinese', () => {
  const extra = '## Q32. 新題目\n\n頁面：vla｜章節：2\n\n### 問題\n內容\n\n### 測驗\n題目\n- [ ] 甲\n- [x] 乙\n';
  const {questions, quiz} = Interview.build(extra, '', 'vla');
  assert.equal(questions[0].id, 1032);
  assert.equal(questions[0].topic, 2);
  assert.equal(questions[0].en.title, 'Q32 | 新題目');
  assert.deepEqual([quiz[0].correct, quiz[0].options], [1, ['甲', '乙']]);
  assert.equal(Interview.build(extra.replace('- [ ] 甲', '- [x] 甲'), '', 'vla').quiz.length, 0, 'two correct options: no quiz');
});

// Exercise the renderer without requiring a browser or installing a DOM dependency.
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.events = {}; this.value = ''; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener(name, callback) { this.events[name] = callback; }
}
test('an interview note renders one headed section per Markdown section, lists and a diagram, in both languages', () => {
  const nodes = Object.fromEntries(['search', 'statusFilter', 'questionList', 'resultCount', 'pagination'].map(id => [id, new Element('div')]));
  const data = JSON.parse(seedOf('genai')), {questions, quiz} = bank('genai');
  const seed = JSON.stringify({...data, questions: [...data.questions, ...questions], quiz: [...data.quiz, ...quiz]});
  nodes.search.value = 'Q31'; nodes.statusFilter.value = 'all';
  const context = vm.createContext({ document: {
    getElementById: id => id === 'seed' ? { textContent: seed } : nodes[id],
    createElement: tag => new Element(tag),
  }, localStorage: { getItem: () => null }, ProgressRecords: require('../shared/progress-records.js') });
  const core = read('shared/study.js').split('document.querySelectorAll("[data-icon]")')[0];
  vm.runInContext(core + ';icon=()=>document.createElement("svg");', context);
  for (const lang of ['zh', 'en']) {
    vm.runInContext(`lang=${JSON.stringify(lang)};renderQuestions();`, context);
    assert.equal(nodes.questionList.children.length, 1);
    const box = nodes.questionList.children[0].children[1], sections = box.children.filter(n => n.tag === 'section');
    assert.deepEqual(sections.map(s => s.children[0].textContent), SECTIONS[lang].headings);
    assert.equal(sections[2].className, 'answer-key');
    assert.ok(sections[1].children.some(n => n.tag === 'ul' && n.children[0].children.some(c => c.tag === 'strong')), 'key terms render as a list with bold terms');
    assert.ok(sections[3].children.some(n => n.tag === 'ol'), 'step by step renders as a numbered list');
    assert.equal(sections[4].children[1].className, 'mini-flow', 'the diagram renders where its section is');
    assert.ok(!box.children.some(n => n.className === 'mini-flow'), 'and only there');
    const summary = nodes.questionList.children[0].children[0].children[0];
    assert.equal(summary.attributes['aria-controls'], 'answer-112');
    assert.equal(summary.attributes['aria-expanded'], 'false');
  }
});
