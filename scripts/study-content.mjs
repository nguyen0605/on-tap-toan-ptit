import calculus from '../content/calculus.mjs';
import probability from '../content/probability.mjs';
import extra from '../content/extra.mjs';
import corrections from '../content/corrections.mjs';
import { fingerprint, sourceText } from './source-text.mjs';
import { escapeHtml } from '../src/exams.js';
import { personalizeGuide } from './personalize-guide.mjs';

export const topics = new Map([...calculus, ...probability, ...extra].map((guide) => [guide.key, guide]));

export function enrichQuestion(question, assignment, label) {
  if (!assignment || assignment.fingerprint !== fingerprint(question)) throw new Error(`Cần rà lại giải thích vì câu nguồn đã thay đổi: ${label}`);
  const topic = topics.get(assignment.guide);
  if (!topic) throw new Error(`Thiếu nội dung học tập: ${label}`);
  const text = sourceText(question.prompt);
  const guide = personalizeGuide(topic, text);
  if (/NaN|undefined/.test([guide.explanation, guide.calculator?.text].join(' '))) throw new Error(`Không đọc được tham số: ${label}`);
  const correction = corrections[guide.key];
  const theoryOnly = /^(Trong kiểm định|D\(aX|Độ lệch chuẩn của trung bình mẫu là|Với hai biến cố|Công thức cộng xác suất)/.test(text);
  const cleanNotation = (value) => value.replaceAll('ᵖⁱ⁄²', 'π/2').replaceAll('ᵖⁱ', 'π');
  return {
    ...question,
    options: question.options.map((option, i) => correction?.options[i] ?? option),
    explanation: escapeHtml(cleanNotation(guide.explanation)),
    knowledge: escapeHtml(cleanNotation(guide.knowledge)),
    calculator: theoryOnly || !guide.calculator ? null : { ...guide.calculator, text: escapeHtml(guide.calculator.text) },
    ...(correction ? { correction: correction.notice } : {}),
  };
}
