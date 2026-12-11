import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { DOMParser } from 'linkedom';
import { parseHtml, validateExam } from '../src/exams.js';
import { enrichQuestion } from '../scripts/study-content.mjs';
import { sourceText } from '../scripts/source-text.mjs';

const assignments = JSON.parse(await readFile('content/assignments.json', 'utf8'));

test('600 questions have concise, fingerprint-matched explanations and knowledge; optional calculator notes cite Casio', async () => {
  let count = 0;
  for (const [folder, subject] of [['GiaiTich', 'calculus'], ['SXTK', 'probability']]) {
    for (const file of (await readdir(folder)).filter((f) => f.endsWith('.html'))) {
      const exam = parseHtml(await readFile(`${folder}/${file}`, 'utf8'), DOMParser);
      const id = `${subject}-${file.replace(/\.html$/, '').split('APMATHS-')[1].toLowerCase()}`;
      for (const q of exam.questions) {
        const enriched = enrichQuestion(q, assignments[id][q.id], `${id}/${q.id}`);
        assert.ok(enriched.explanation && enriched.knowledge);
        // Keep the visible panel below 130 words, including keypress guidance.
        const words = [enriched.explanation, enriched.knowledge, enriched.calculator?.text || ''].join(' ').split(/\s+/).length;
        assert.ok(words <= 130, `${id}/${q.id}: ${words} words`);
        if (enriched.calculator) assert.match(enriched.calculator.source, /^https:\/\/support\.casio\.com\/global\/vi\/fx\/manual\/fx-580VNX_VI\//);
        assert.throws(() => enrichQuestion({ ...q, correct: (q.correct + 1) % 4 }, assignments[id][q.id], 'changed source'));
        count++;
      }
    }
  }
  assert.equal(count, 600);
});

test('opposite convergence cases and even/odd sine powers receive their own explanations', async () => {
  const collected = [];
  for (const file of await readdir('GiaiTich')) {
    const exam = parseHtml(await readFile(`GiaiTich/${file}`, 'utf8'), DOMParser);
    const id = `calculus-${file.replace(/\.html$/, '').split('APMATHS-')[1].toLowerCase()}`;
    collected.push(...exam.questions.map((q) => ({ text: sourceText(q.prompt), study: enrichQuestion(q, assignments[id][q.id], q.id) })));
  }
  const find = (part) => collected.filter((q) => q.text.includes(part));
  for (const q of find('((2n+1)/(3n+2)')) assert.match(q.study.explanation, /2\/3.*hội tụ/);
  for (const q of find('((5n+1)/(4n+3)')) assert.match(q.study.explanation, /5\/4.*phân kỳ/);
  for (const q of find('∫(sin)^(3)')) assert.match(q.study.explanation, /cos³/);
  for (const q of find('(x)^((3)/(2))(1−x())^((1)/(2))')) assert.match(q.study.explanation, /phân kỳ/);
  for (const q of find('(x)^((1)/(2))(1−x())^((4)/(3))')) assert.match(q.study.explanation, /phân kỳ/);
  for (const q of find('(x)^((1)/(2))(1−x())^((1)/(2))')) assert.match(q.study.explanation, /hội tụ/);
});

test('corrected improper integral agrees with independent numerical quadrature', async () => {
  const exam = parseHtml(await readFile('GiaiTich/Giải-tích-1-APMATHS-4AKMF9WC.html', 'utf8'), DOMParser);
  const q = exam.questions[32];
  const result = enrichQuestion(q, assignments['calculus-4akmf9wc'].q33, 'integral');
  const n = 10000; let sum = 0;
  // x=t² removes the integrable singularity at zero.
  for (let i = 0; i <= n; i++) sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * 2 / (1 + (i / n) ** 3);
  const numeric = sum / (3 * n);
  const exact = 2 * Math.log(2) / 3 + 2 * Math.PI / (3 * Math.sqrt(3));
  assert.ok(Math.abs(numeric - exact) < 1e-10);
  assert.ok(Math.abs(numeric - 2 * Math.log(2)) > 0.2);
  assert.match(result.options[result.correct], /\\sqrt\{3\}/);
  assert.ok(result.correction);
});

test('import/export preserves study fields and rejects untrusted calculator source links', () => {
  const input = { questions: [{ prompt: 'q', options: ['a', 'b'], correct: 0, explanation: 'why', knowledge: 'remember', calculator: { text: 'steps', source: 'javascript:alert(1)' } }] };
  const [q] = validateExam(input).questions;
  assert.equal(q.explanation, 'why'); assert.equal(q.knowledge, 'remember'); assert.equal(q.calculator.text, 'steps');
  assert.equal(q.calculator.source, undefined);
  input.questions[0].calculator = 'MENU → Calculate';
  assert.equal(validateExam(input).questions[0].calculator.text, 'MENU → Calculate');
});
