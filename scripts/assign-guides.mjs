// Explicit authoring step, never run implicitly during a build. The committed
// assignment fingerprints stop a changed question receiving a stale explanation.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { DOMParser } from 'linkedom';
import { parseHtml } from '../src/exams.js';
import calculus from '../content/calculus.mjs';
import probability from '../content/probability.mjs';
import { sourceText, signature, fingerprint } from './source-text.mjs';

const result = {};
const missing = [];
for (const [folder, subject, topics] of [['GiaiTich', 'calculus', calculus], ['SXTK', 'probability', probability]]) {
  const exams = [];
  const catalog = {};
  for (const file of (await readdir(folder)).filter((f) => f.endsWith('.html')).sort()) {
    const exam = parseHtml(await readFile(`${folder}/${file}`, 'utf8'), DOMParser);
    exam.id = `${subject}-${file.replace(/\.html$/, '').split('APMATHS-')[1].toLowerCase()}`;
    exams.push(exam);
    exam.questions.forEach((q, i) => {
      const list = catalog[i + 1] ||= new Map();
      if (!list.has(signature(q.prompt))) list.set(signature(q.prompt), q);
    });
  }
  const lookup = new Map();
  for (const guide of topics) for (const label of guide.variants.split(' ')) {
    const [index, variant] = label.split('.').map(Number);
    const question = [...(catalog[index]?.values() || [])][variant];
    if (!question) throw new Error(`Nhãn nội dung không tồn tại: ${label}`);
    lookup.set(signature(question.prompt), guide.key);
  }
  for (const exam of exams) {
    result[exam.id] = {};
    for (const q of exam.questions) {
      let guide = lookup.get(signature(q.prompt));
      const text = sourceText(q.prompt);
      // Audit exceptions: coefficients and exponents can change convergence or
      // require a different method, so these must never share a numeric mask.
      if (guide === 'c-39.3' && text.includes('(2n+1)/(3n+2)')) guide = 'c-36.1';
      if (guide === 'c-30.3' && text.includes('(sin)^(3)')) guide = 'c-29.5';
      if (guide === 'c-33.4' && text.includes('(x)^((3)/(2))')) guide = 'c-32.3';
      if (guide === 'c-33.4' && text.includes('(1−x())^((4)/(3))')) guide = 'c-beta-end';
      if (!guide) missing.push(`${exam.id} ${q.id}: ${sourceText(q.prompt)}`);
      else result[exam.id][q.id] = { guide, fingerprint: fingerprint(q) };
    }
  }
}
if (missing.length) { console.error(missing.join('\n')); process.exitCode = 1; }
else { await writeFile('content/assignments.json', JSON.stringify(result, null, 2) + '\n'); console.log('Đã gắn nội dung học tập cho 600 câu, có dấu vân tay kiểm tra nguồn.'); }
