import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { DOMParser } from 'linkedom';
import { parseHtml, SUBJECTS } from '../src/exams.js';
import { enrichQuestion } from './study-content.mjs';

const assignments = JSON.parse(await readFile('content/assignments.json', 'utf8'));

await mkdir('public/exams', { recursive: true });
const manifest = [];
for (const [folder, subject] of [['GiaiTich', 'calculus'], ['SXTK', 'probability']]) {
  for (const file of (await readdir(folder)).filter((f) => f.endsWith('.html')).sort()) {
    const html = await readFile(`${folder}/${file}`, 'utf8');
    const exam = parseHtml(html, DOMParser);
    const code = file.replace(/\.html$/, '').split('APMATHS-')[1];
    const id = `${subject}-${code.toLowerCase()}`;
    Object.assign(exam, { id, subject, code, title: `Đề APMATHS · ${code}`, duration: subject === 'calculus' ? 60 : 45 });
    exam.questions = exam.questions.map((q) => enrichQuestion(q, assignments[id]?.[q.id], `${id}/${q.id}`));
    if (exam.questions.some((q) => q.correct === null)) throw new Error(`Thiếu đáp án: ${file}`);
    // Every rendered MathJax reference must resolve within the same question fragment.
    for (const q of exam.questions) {
      const fragment = new DOMParser().parseFromString(`<html><body>${q.prompt}${q.options.join('')}</body></html>`, 'text/html');
      for (const use of fragment.querySelectorAll('use')) {
        const ref = use.getAttribute('xlink:href') || use.getAttribute('href');
        if (ref?.startsWith('#') && !fragment.getElementById(ref.slice(1))) throw new Error(`Công thức thiếu glyph: ${file} ${q.id} ${ref}`);
      }
    }
    await writeFile(`public/exams/${id}.json`, JSON.stringify(exam));
    manifest.push({ id, subject, code, title: exam.title, count: exam.questions.length, duration: exam.duration, file: `exams/${id}.json` });
  }
}
await writeFile('public/exams/manifest.json', JSON.stringify(manifest, null, 2));
console.log(`Đã chuyển ${manifest.length} đề, ${manifest.reduce((sum, e) => sum + e.count, 0)} câu hỏi: ${Object.values(SUBJECTS).slice(0, 2).join(' / ')}.`);
