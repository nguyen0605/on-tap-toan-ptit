import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { DOMParser } from 'linkedom';
import { parseHtml, parseText, validateExam, scoreExam, shuffle } from '../src/exams.js';

test('all 17 source exams retain 600 questions, four options, SVG formula references and answer keys', async () => {
  let total = 0; let exams = 0;
  for (const folder of ['GiaiTich', 'SXTK']) for (const file of await readdir(folder)) {
    const exam = parseHtml(await readFile(`${folder}/${file}`, 'utf8'), DOMParser);
    assert.equal(exam.questions.length, folder === 'GiaiTich' ? 40 : 30);
    for (const q of exam.questions) {
      assert.equal(q.options.length, 4);
      assert.notEqual(q.correct, null);
      for (const html of [q.prompt, ...q.options]) {
        const doc = new DOMParser().parseFromString(`<html><body>${html}</body></html>`, 'text/html');
        for (const use of doc.querySelectorAll('use')) {
          const ref = use.getAttribute('href') || use.getAttribute('xlink:href');
          assert.ok(doc.getElementById(ref.slice(1)), `${file}: ${ref} must resolve in its own fragment`);
        }
      }
    }
    total += exam.questions.length; exams++;
  }
  assert.equal(exams, 17); assert.equal(total, 600);
});
test('TXT imports separate and per-question answer keys, inline options and escaped HTML', async () => {
  const exam = parseText(await readFile('public/de-mau.txt', 'utf8'));
  assert.equal(exam.questions.length, 2);
  assert.deepEqual(exam.questions.map((q) => q.correct), [1, 2]);
  const inline = parseText('Câu 1. <img src=x onerror=alert(1)>\nA. Một B. Hai C. Ba D. Bốn\nĐáp án: C\nCâu 2. Câu chưa có khóa\nA. Có\nB. Không');
  assert.equal(inline.questions[0].correct, 2);
  assert.equal(inline.questions[1].correct, null);
  assert.ok(inline.questions[0].prompt.includes('&lt;img'));
  assert.equal(inline.questions[0].options[1], 'Hai');
});
test('JSON validates answer boundaries and normalizes letter keys', () => {
  const q = { prompt: 'Question', options: ['Yes', 'No'], correct: 'B' };
  assert.equal(validateExam({ questions: [q] }).questions[0].correct, 1);
  assert.throws(() => validateExam({ questions: [{ ...q, correct: 3 }] }));
  assert.throws(() => validateExam({ questions: [{ ...q, options: [''] }] }));
  assert.throws(() => parseText('Đề scan không có văn bản câu hỏi'));
});
test('scoring excludes unkeyed questions, preserves blanks and scores answer index zero', () => {
  const questions = [{ id: 'a', correct: 0 }, { id: 'b', correct: 1 }, { id: 'c', correct: null }];
  assert.deepEqual(scoreExam(questions, { a: 0, c: 0 }), { correct: 1, keyed: 2, answered: 2, total: 3, score: '5.00' });
  assert.equal(scoreExam([{ id: 'a', correct: null }], {}).score, null);
  const order = ['a', 'b', 'c'];
  assert.deepEqual(shuffle(order).sort(), order);
});
