export const SUBJECTS = { calculus: 'Giải tích 1', probability: 'Xác suất thống kê', other: 'Môn khác' };
export const letter = (i) => String.fromCharCode(65 + i);
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function validateExam(input) {
  if (!input || !Array.isArray(input.questions) || !input.questions.length) throw new Error('Không tìm thấy câu hỏi. Hãy dùng file mẫu để kiểm tra cấu trúc đề.');
  if (input.questions.length > 500) throw new Error('Mỗi đề hỗ trợ tối đa 500 câu hỏi.');
  return {
    title: String(input.title || 'Đề tự nạp').slice(0, 160),
    subject: Object.hasOwn(SUBJECTS, input.subject) ? input.subject : 'other',
    questions: input.questions.map((q, i) => {
      const prompt = String(q.prompt ?? q.question ?? '').trim();
      if (!prompt || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6 || q.options.some((o) => !String(o).trim())) throw new Error(`Câu ${i + 1}: cần nội dung và từ 2 đến 6 phương án không rỗng.`);
      let correct = q.correct ?? q.answer ?? null;
      if (typeof correct === 'string') correct = /^[A-F]$/i.test(correct.trim()) ? correct.trim().toUpperCase().charCodeAt(0) - 65 : NaN;
      if (correct !== null && (!Number.isInteger(correct) || correct < 0 || correct >= q.options.length)) throw new Error(`Câu ${i + 1}: đáp án không khớp phương án.`);
      const calculatorText = typeof q.calculator === 'string' ? q.calculator : q.calculator?.text;
      const source = q.calculator?.source;
      const safeSource = typeof source === 'string' && /^https:\/\/support\.casio\.com\/global\/vi\/fx\/manual\/fx-580VNX_VI\//.test(source) ? source : '';
      return { id: `q${i + 1}`, prompt, options: q.options.map(String), correct, explanation: String(q.explanation || ''), knowledge: String(q.knowledge || ''), calculator: calculatorText ? { text: String(calculatorText), ...(safeSource ? { source: safeSource } : {}) } : null };
    }),
  };
}

export function parseHtml(html, Parser = globalThis.DOMParser) {
  const doc = new Parser().parseFromString(html, 'text/html');
  const rows = [...doc.querySelectorAll('.practice-question')];
  if (!rows.length) {
    doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
    doc.querySelectorAll('p,div,br,article,li,tr,h1,h2,h3').forEach((el) => el.appendChild(doc.createTextNode('\n')));
    return parseText(doc.body.textContent || doc.documentElement.textContent);
  }
  const answers = new Map([...doc.querySelectorAll('.answer-item')].map((el) => {
    const match = el.textContent.trim().match(/^(\d+)\s*[.):\-]?\s*([A-F])\b/i);
    return match ? [Number(match[1]), match[2].toUpperCase().charCodeAt(0) - 65] : [null, null];
  }));
  return validateExam({
    title: doc.querySelector('h1')?.textContent.trim() || doc.title,
    questions: rows.map((row, i) => ({
      prompt: row.querySelector('.practice-question-title .rich')?.innerHTML || '',
      options: [...row.querySelectorAll('.practice-option')].map((el) => el.querySelector('.rich')?.innerHTML || ''),
      correct: answers.get(Number(row.querySelector('.practice-question-title strong')?.textContent.match(/\d+/)?.[0]) || i + 1) ?? null,
    })),
  });
}

export function parseText(source) {
  const text = source.replace(/\r/g, '').replace(/\u00a0/g, ' ');
  // A separate numbered answer table is optional. Per-question keys are also supported.
  const table = text.match(/(?:^|\n)\s*(?:BẢNG\s+)?ĐÁP\s*ÁN\s*[:：]?\s*\n([\s\S]*)$/i);
  const keys = new Map();
  if (table) for (const m of table[1].matchAll(/(\d+)\s*[.\-):]?\s*([A-F])\b/gi)) keys.set(Number(m[1]), m[2].toUpperCase().charCodeAt(0) - 65);
  const body = table ? text.slice(0, table.index) : text;
  const starts = [...body.matchAll(/(?:^|\n)\s*(?:Câu\s*|Question\s*|(?=\d+[.)]))(\d+)\s*[.):\-]\s*/gi)];
  if (!starts.length) throw new Error('Chưa nhận diện được câu hỏi. Mỗi câu cần bắt đầu bằng “Câu 1.” và phương án A., B., C., D. PDF ảnh cần chuyển sang văn bản trước.');
  const questions = starts.map((m, i) => {
    let block = body.slice(m.index + m[0].length, starts[i + 1]?.index ?? body.length).trim();
    const key = block.match(/(?:^|\n)\s*Đáp\s*án\s*[:：]\s*([A-F])\b/i);
    if (key) block = block.slice(0, key.index).trim();
    const options = [...block.matchAll(/(?:^|\n|[ \t]+)([A-F])[.)]\s+/g)];
    if (options.some((o, n) => o[1] !== letter(n))) throw new Error(`Câu ${m[1]}: các phương án cần theo thứ tự A., B., C., D.`);
    return {
      prompt: escapeHtml(block.slice(0, options[0]?.index ?? block.length).trim()).replace(/\n/g, '<br>'),
      options: options.map((o, n) => escapeHtml(block.slice(o.index + o[0].length, options[n + 1]?.index ?? block.length).trim()).replace(/\n/g, '<br>')),
      correct: key ? key[1].toUpperCase().charCodeAt(0) - 65 : keys.get(Number(m[1])) ?? null,
    };
  });
  return validateExam({ title: body.slice(0, starts[0].index).trim() || 'Đề tự nạp', questions });
}

export function scoreExam(questions, answers) {
  const keyed = questions.filter((q) => q.correct !== null);
  const correct = keyed.filter((q) => answers[q.id] === q.correct).length;
  const answered = questions.filter((q) => Number.isInteger(answers[q.id])).length;
  return { correct, keyed: keyed.length, answered, total: questions.length, score: keyed.length ? (10 * correct / keyed.length).toFixed(2) : null };
}

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
