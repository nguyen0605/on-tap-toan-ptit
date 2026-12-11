import { parseHtml, parseText, validateExam } from './exams';

export async function importFile(file) {
  if (file.size > 20 * 1024 * 1024) throw new Error('File quá lớn. Vui lòng chọn file dưới 20 MB.');
  const ext = file.name.split('.').pop().toLowerCase();
  let result;
  if (ext === 'json') result = validateExam(JSON.parse(await file.text()));
  else if (ext === 'html' || ext === 'htm') result = parseHtml(await file.text());
  else if (ext === 'txt') result = parseText(await file.text());
  else if (ext === 'docx') {
    const mammoth = await import('mammoth/mammoth.browser');
    const { value } = await (mammoth.default || mammoth).extractRawText({ arrayBuffer: await file.arrayBuffer() });
    result = parseText(value);
  } else if (ext === 'pdf') {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    const task = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > 100) throw new Error('Hỗ trợ PDF tối đa 100 trang.');
      let text = '';
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n);
        const content = await page.getTextContent();
        let lastY = null;
        for (const item of content.items) {
          if (!('str' in item)) continue;
          if (lastY !== null && Math.abs(item.transform[5] - lastY) > 3) text += '\n';
          text += item.str + (item.hasEOL ? '\n' : ' ');
          lastY = item.transform[5];
        }
        text += '\n';
      }
      result = parseText(text);
    } finally { await task.destroy(); }
  } else throw new Error('Hãy chọn HTML, JSON, TXT, DOCX hoặc PDF có lớp văn bản.');
  if (result.title === 'Đề tự nạp') result.title = file.name.replace(/\.[^.]+$/, '');
  return result;
}
