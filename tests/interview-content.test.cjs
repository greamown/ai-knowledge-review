const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const guide = fs.readFileSync(path.join(root, 'AMD_Qualcomm_AI_Interview_Questions_Q01-Q31_2026-11-09.md'), 'utf8');
const pages = ['genai', 'agent', 'vla'].map(topic => {
  const html = fs.readFileSync(path.join(root, topic, 'index.html'), 'utf8');
  return { topic, seed: html.match(/<script id="seed" type="application\/json">([\s\S]*?)<\/script>/)[1] };
});
const expected = [86,87,88,24,26,28,89,90,98,99,100,101,102,103,104,105,106,28,29,30,30,31,107,108,109,31,32,110,111,32,112];

test('Q01–Q31 each map to a stable bilingual note, matching the guide and quiz feedback', () => {
  const notes = pages.flatMap(({ topic, seed }) => JSON.parse(seed).questions.filter(q => q.interviewId).map(q => ({ ...q, topicPage: topic })));
  assert.equal(notes.length, 31);
  assert.equal(new Set(notes.map(q => q.interviewId)).size, 31);
  for (let i = 1; i <= 31; i++) {
    const id = `Q${String(i).padStart(2, '0')}`;
    const q = notes.find(q => q.interviewId === id);
    assert.ok(q, `${id}: missing note`);
    assert.equal(q.id, expected[i - 1], `${id}: progress ID changed`);
    const section = guide.split(`## ${id}. `)[1].split('\n---\n')[0];
    for (const heading of ['問題', '容易理解答案', '詳細答案', '圖示表示', '追問與答案', '量測與驗收']) assert.ok(section.includes(`### ${heading}\n`));
    for (const label of ['問題', '容易理解答案', '詳細答案', '追問', '追問答案']) {
      const text = q.answer.match(new RegExp(`(?:^|\\n\\n)${label}：\\s*([\\s\\S]*?)(?=\\n\\n|$)`))[1];
      assert.ok(text.trim().length > 10);
      assert.ok(section.includes(text), `${id}: guide and site differ in ${label}`);
    }
    for (const label of ['Question', 'Simple answer', 'Detailed answer', 'Follow-up', 'Follow-up answer']) assert.match(q.en.answer, new RegExp(`(?:^|\\n\\n)${label}:\\s*\\S`));
    assert.ok(q.flows.length && q.en.flows.length);
    for (const step of q.flows[0].steps) assert.ok(section.includes(step));
    assert.doesNotMatch(JSON.stringify(q.en), /[㐀-鿿]/);
    const data = JSON.parse(pages.find(p => p.topic === q.topicPage).seed);
    const quiz = data.quiz.find(item => item.id === q.id);
    assert.ok(quiz, `${id}: missing practice question`);
    assert.equal(quiz.explain, q.answer);
    assert.equal(quiz.en.explain, q.en.answer);
  }
});

// Exercise the renderer without requiring a browser or installing a DOM dependency.
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.events = {}; this.value = ''; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener(name, callback) { this.events[name] = callback; }
}
test('interview search renders separate answer headings and a diagram in both languages', () => {
  const nodes = Object.fromEntries(['search', 'statusFilter', 'questionList', 'resultCount', 'pagination'].map(id => [id, new Element('div')]));
  const { seed } = pages[0];
  nodes.search.value = 'Q31'; nodes.statusFilter.value = 'all';
  const context = vm.createContext({ document: {
    getElementById: id => id === 'seed' ? { textContent: seed } : nodes[id],
    createElement: tag => new Element(tag),
  }, localStorage: { getItem: () => null }, ProgressRecords: require('../shared/progress-records.js') });
  const core = fs.readFileSync(path.join(root, 'shared/study.js'), 'utf8').split('document.querySelectorAll("[data-icon]")')[0];
  vm.runInContext(core + ';icon=()=>document.createElement("svg");', context);
  for (const [language, labels] of [['zh', ['問題', '容易理解答案', '詳細答案', '追問', '追問答案']], ['en', ['Question', 'Simple answer', 'Detailed answer', 'Follow-up', 'Follow-up answer']]]) {
    vm.runInContext(`lang=${JSON.stringify(language)};renderQuestions();`, context);
    assert.equal(nodes.questionList.children.length, 1);
    const box = nodes.questionList.children[0].children[1];
    const headings = box.children.filter(n => n.tag === 'h4').map(n => n.textContent);
    assert.deepEqual(headings.slice(0, 5), labels);
    assert.ok(box.children.some(n => n.className === 'mini-flow'));
    const summary = nodes.questionList.children[0].children[0].children[0];
    assert.equal(summary.attributes['aria-controls'], 'answer-112');
    assert.equal(summary.attributes['aria-expanded'], 'false');
  }
});
