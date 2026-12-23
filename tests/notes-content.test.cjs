// The notes live in content/<topic>.*.md and interview/questions.*.md; shared/notes.js turns them into what study.js reads.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Notes = require('../shared/notes.js');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const PAGES = ['agent', 'genai', 'vla', 'systems'];
const seedOf = page => JSON.parse(read(`${page}/index.html`).match(/<script id="seed" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const files = page => [`content/${page}.zh.md`, `content/${page}.en.md`, 'interview/questions.zh.md', 'interview/questions.en.md'].map(read);
const merged = page => Notes.merge(seedOf(page), page, files(page));
const bank = page => Notes.build(read('interview/questions.zh.md'), read('interview/questions.en.md'), page);
const range = (from, to, skip = []) => Array.from({length: to - from + 1}, (_, i) => from + i).filter(id => !skip.includes(id));
// Saved progress is keyed by these IDs; changing one loses that note's progress. The gaps are interview questions.
const NOTE_IDS = {agent: range(1, 27), genai: range(1, 97, [86, 87, 88, 89, 90]), vla: range(0, 35, [24, 26, 28, 30, 31, 32]), systems: [...range(5, 16), ...range(1, 4)]};
const INTERVIEW_IDS = [86,87,88,24,26,28,89,90,98,99,100,101,102,103,104,105,106,28,29,30,30,31,107,108,109,31,32,110,111,32,112]; // Q01–Q31
const QUIZZES = {agent: 15, genai: 34, vla: 30, systems: 16};
const SECTIONS = {
  zh: {required: ['名詞白話', '一句話結論', '逐步推導', '面試官想聽什麼', '常見錯誤', '追問', '延伸深挖'], flow: '圖示', measure: '量測與驗收', ask: '**問：**', answer: '**答：**'},
  en: {required: ['Key terms', 'One-line answer', 'Step by step', 'What the interviewer listens for', 'Common mistakes', 'Follow-up', 'Going deeper'], flow: 'Diagram', measure: 'Measure and accept', ask: '**Q:**', answer: '**A:**'}
};

// Every note: the required sections in order (a diagram may follow the steps; interview questions also need both
// optional ones), and every follow-up and deeper question answered.
function checkNote(q, interview) {
  const label = interview ? q.interviewId : `note ${q.id}`;
  for (const [lang, fields] of [['zh', q], ['en', q.en]]) {
    const {required, flow, measure, ask, answer} = SECTIONS[lang], headings = fields.sections.map(s => s.heading);
    const expected = [...required.slice(0, 3), ...(interview || headings.includes(flow) ? [flow] : []), ...required.slice(3), ...(interview || headings.includes(measure) ? [measure] : [])];
    assert.deepEqual(headings, expected, `${label} ${lang}: sections`);
    for (const s of fields.sections) assert.ok(s.body.length > 10, `${label} ${lang}: empty ${s.heading}`);
    for (const [heading, min] of [[required[5], 1], [required[6], 2]]) {
      const paragraphs = fields.sections.find(s => s.heading === heading).body.split(/\n\s*\n/);
      assert.ok(paragraphs.length >= min * 2 && paragraphs.length % 2 === 0, `${label} ${lang}: ${heading} needs question/answer pairs`);
      paragraphs.forEach((p, n) => assert.ok(p.startsWith(n % 2 ? answer : ask), `${label} ${lang}: ${heading} paragraph ${n + 1}`));
    }
    for (const f of fields.flows) assert.ok(f.steps.length >= 2, `${label} ${lang}: a diagram needs at least two steps`);
  }
  assert.deepEqual(q.en.flows.map(f => f.steps.length), q.flows.map(f => f.steps.length), `${label}: diagrams differ between languages`);
  if (interview) assert.ok(q.flows.length, `${label}: diagram`);
  assert.doesNotMatch(JSON.stringify(q.en), /[　-〿㐀-鿿＀-￯]/, `${label}: untranslated English`);
}

for (const page of PAGES) test(`${page}: every note keeps its progress ID and chapter, with every section in both languages`, () => {
  const {questions, quiz, site} = merged(page), chapters = site.copy.zh.labels.length;
  const own = questions.filter(q => !q.interviewId);
  assert.deepEqual(own.map(q => q.id), NOTE_IDS[page]);
  assert.equal(new Set(questions.map(q => q.id)).size, questions.length, 'IDs collide');
  for (const q of questions) {
    assert.ok(Number.isInteger(q.topic) && q.topic >= 0 && q.topic < chapters, `note ${q.id}: no such chapter`);
    checkNote(q, Boolean(q.interviewId));
    for (const source of q.sources || []) assert.equal(new URL(source.url).protocol, 'https:', `note ${q.id}: reference must use HTTPS`);
  }
  assert.equal(quiz.filter(item => own.some(q => q.id === item.id)).length, QUIZZES[page], 'practice questions');
  for (const item of quiz) {
    const note = questions.find(q => q.id === item.id);
    for (const [fields, n] of [[item, note], [item.en, note.en]]) {
      assert.ok(fields.prompt.trim());
      assert.equal(fields.options.length, 4);
      assert.equal(new Set(fields.options).size, 4);
      assert.equal(fields.explain, n.sections[1].body, `note ${item.id}: feedback is the one-line answer`);
      assert.doesNotMatch(fields.explain, /\*\*|`/, `note ${item.id}: the one-line answer is shown as plain text`);
    }
    assert.equal(item.en.correct, item.correct, `note ${item.id}: correct option differs between languages`);
  }
});

test('Q01–Q31 keep their pages and progress IDs, and each has a practice question', () => {
  const notes = PAGES.flatMap(page => bank(page).questions);
  assert.equal(notes.length, 31);
  INTERVIEW_IDS.forEach((id, i) => {
    const key = `Q${String(i + 1).padStart(2, '0')}`, q = notes.find(n => n.interviewId === key);
    assert.equal(q?.id, id, `${key}: progress ID changed`);
  });
  for (const page of PAGES) for (const q of bank(page).questions) assert.ok(bank(page).quiz.some(x => x.id === q.id), `${q.interviewId}: missing practice question`);
});

test('pages hold only settings in their seed and load the notes before study.js runs', () => {
  for (const page of PAGES) {
    const seed = seedOf(page), html = read(`${page}/index.html`);
    assert.deepEqual([seed.questions, seed.quiz], [[], []], `${page}: notes left in the seed`);
    assert.match(html, new RegExp(`await Notes\\.start\\("${page}"\\)`));
    assert.doesNotMatch(html, /<script src="\.\.\/shared\/study\.js">/, `${page}: study.js must run after the notes load`);
  }
});

test('the loader reads note keys, legacy keys, captioned diagrams and references', () => {
  const md = '## 5. 標題\n\n章節：2\n舊鍵：tools:What is it? A, B\n\n### 問題\n內容\n\n### 圖示\n第一段\n甲 → 乙 → 丙\n丁 → 戊\n\n### 延伸閱讀\n- [Paper](https://example.com/p)\n- [Bad](http://example.com)\n';
  const [q] = Notes.build(md, '').questions;
  assert.deepEqual([q.id, q.topic, q.title, q.legacyKey], [5, 2, '標題', 'tools:What is it? A, B']);
  assert.deepEqual(q.flows, [{caption: '第一段', steps: ['甲', '乙', '丙']}, {steps: ['丁', '戊']}]);
  assert.deepEqual(q.sources, [{title: 'Paper', url: 'https://example.com/p'}], 'only https links');
  assert.ok(!q.sections.some(s => s.heading === '延伸閱讀'), 'references show in the footer, not as a section');
  assert.equal(q.en.title, '標題', 'English falls back to Chinese');
});

test('an interview question without 編號 gets 1000 + its number, and two correct options give no quiz', () => {
  const extra = '## Q32. 新題目\n\n頁面：vla｜章節：2\n\n### 問題\n內容\n\n### 測驗\n題目\n- [ ] 甲\n- [x] 乙\n';
  const {questions, quiz} = Notes.build(extra, '', 'vla');
  assert.deepEqual([questions[0].id, questions[0].topic, questions[0].en.title], [1032, 2, 'Q32 | 新題目']);
  assert.deepEqual([quiz[0].correct, quiz[0].options], [1, ['甲', '乙']]);
  assert.equal(Notes.build(extra.replace('- [ ] 甲', '- [x] 甲'), '', 'vla').quiz.length, 0);
});

// Exercise the renderer without requiring a browser or installing a DOM dependency.
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.events = {}; this.value = ''; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener(name, callback) { this.events[name] = callback; }
}
function render(page, search) {
  const nodes = Object.fromEntries(['search', 'statusFilter', 'questionList', 'resultCount', 'pagination'].map(id => [id, new Element('div')]));
  const seed = JSON.stringify(merged(page));
  nodes.search.value = search; nodes.statusFilter.value = 'all';
  const context = vm.createContext({ document: {
    getElementById: id => id === 'seed' ? { textContent: seed } : nodes[id],
    createElement: tag => new Element(tag),
  }, localStorage: { getItem: () => null }, ProgressRecords: require('../shared/progress-records.js') });
  vm.runInContext(read('shared/study.js').split('document.querySelectorAll("[data-icon]")')[0] + ';icon=()=>document.createElement("svg");', context);
  return lang => { vm.runInContext(`lang=${JSON.stringify(lang)};renderQuestions();`, context); return nodes.questionList.children; };
}
test('a note renders one headed section per Markdown section, lists and its diagrams in place, in both languages', () => {
  const show = render('agent', 'Enterprise Meeting');
  for (const lang of ['zh', 'en']) {
    const items = show(lang);
    assert.equal(items.length, 1);
    const box = items[0].children[1], sections = box.children.filter(n => n.tag === 'section');
    assert.equal(sections[1].className, 'answer-key');
    assert.ok(sections[0].children.some(n => n.tag === 'ul' && n.children[0].children.some(c => c.tag === 'strong')), 'key terms render as a list with bold terms');
    assert.ok(sections[2].children.some(n => n.tag === 'ol'), 'step by step renders as a numbered list');
    assert.equal(sections[3].children.filter(n => n.className === 'mini-flow').length, 3, 'three captioned diagrams, in their section');
    assert.ok(sections[3].children[1].children[0].tag === 'small', 'with captions');
    assert.ok(!box.children.some(n => n.className === 'mini-flow'), 'and only there');
    assert.equal(items[0].children[0].children[0].attributes['aria-controls'], 'answer-27');
  }
});

test('systems: both languages cover W01 to W52 in order', () => {
  const months = merged('systems').questions.slice(0, 12);
  for (const lang of ['zh', 'en']) {
    const weeks = months.flatMap(q => {
      const note = lang === 'en' ? q.en : q;
      assert.ok(note.sources.length);
      return [...note.sections[2].body.matchAll(/W(\d\d) ·/g)].map(m => Number(m[1]));
    });
    assert.deepEqual(weeks, range(1, 52));
  }
});
