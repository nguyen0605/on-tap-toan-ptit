import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

test('library, formula rendering, practice, persisted progress, grading and history', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('.exam-card')).toHaveCount(17);
  await page.getByRole('tab', { name: 'Giải tích 1' }).click();
  await expect(page.locator('.exam-card')).toHaveCount(9);
  await page.getByRole('tab', { name: 'Xác suất thống kê' }).click();
  await expect(page.locator('.exam-card')).toHaveCount(8);
  await page.getByRole('textbox', { name: 'Tìm đề theo tên hoặc mã' }).fill('A3UTXJBW');
  await expect(page.locator('.exam-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Làm bài A3UTXJBW', exact: true }).click();
  await page.getByRole('button', { name: 'Bắt đầu làm bài', exact: true }).click();
  await expect(page.getByRole('radiogroup')).toBeVisible();
  await expect(page.locator('.question-prompt mjx-container svg')).not.toHaveCount(0);
  // Sanitization must preserve the SVG use elements and namespace every local reference.
  const svg = await page.locator('.question-card').evaluate((el) => {
    const uses = [...el.querySelectorAll('use')];
    return { count: uses.length, missing: uses.filter((u) => !document.getElementById((u.getAttribute('xlink:href') || u.getAttribute('href') || '').slice(1))).length };
  });
  expect(svg.count).toBeGreaterThan(0); expect(svg.missing).toBe(0);
  await page.getByRole('radio').nth(0).click();
  await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click();
  await expect(page.locator('.feedback')).toBeVisible();
  await page.getByRole('button', { name: 'Đánh dấu', exact: true }).click();
  await page.getByRole('button', { name: 'Câu tiếp' }).click();
  await page.getByRole('button', { name: 'Lưu & về thư viện' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Tiếp tục làm bài' }).click();
  await expect(page.locator('.question-heading')).toContainText('Câu 2');
  await page.getByRole('button', { name: 'Nộp bài & xem kết quả' }).click();
  await page.getByRole('button', { name: 'Xác nhận nộp bài' }).click();
  await expect(page.locator('.result-hero')).toBeVisible();
  await expect(page.locator('.review-card')).toHaveCount(30);
  await page.getByRole('button', { name: 'Về thư viện', exact: true }).click();
  await expect(page.locator('.resume-banner')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lịch sử', exact: true }).click();
  await expect(page.locator('.history-list>button')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('mobile TXT import, key editing, completing a custom exam, export and deletion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.exam-card')).toHaveCount(17);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('nav').getByRole('button', { name: 'Nạp đề riêng' }).click();
  await page.locator('input[type=file]').setInputFiles('public/de-mau.txt');
  await expect(page.getByRole('heading', { name: 'Kiểm tra đề vừa nạp' })).toBeVisible();
  await page.getByRole('button', { name: 'Lưu 2 câu vào thư viện' }).click();
  await expect(page.locator('.exam-card')).toHaveCount(1);
  await page.locator('.start-button').click();
  await page.getByRole('button', { name: 'Bắt đầu làm bài', exact: true }).click();
  await expect(page.locator('.question-prompt .katex')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('radio').nth(1).click();
  await page.getByRole('button', { name: 'Câu tiếp' }).click();
  await page.getByRole('radio').nth(2).click();
  await page.getByRole('button', { name: 'Nộp bài', exact: true }).click();
  await page.getByRole('button', { name: 'Xác nhận nộp bài' }).click();
  await expect(page.locator('.score strong')).toHaveText('10.00');
  await page.getByRole('button', { name: 'Về thư viện', exact: true }).click();
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Xuất đề/ }).click();
  const download = await file;
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(exported.questions).toHaveLength(2);
  await page.getByRole('button', { name: /^Xóa đề/ }).click();
  await page.getByRole('button', { name: 'Xóa đề', exact: true }).click();
  await expect(page.locator('.exam-card')).toHaveCount(0);
});

test('exam hides checks, automatically submits on expiry, and rejects malicious imported markup', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.exam-card')).toHaveCount(17);
  await page.locator('.start-button').first().click();
  await page.getByRole('button', { name: /^Thi thử/ }).click();
  await page.getByRole('button', { name: 'Bắt đầu làm bài', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Kiểm tra', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Lưu & về thư viện' }).click();
  await page.evaluate(() => { const run = JSON.parse(localStorage.getItem('quiz-progress-v1')); run.deadline = Date.now() - 1000; localStorage.setItem('quiz-progress-v1', JSON.stringify(run)); });
  await page.reload();
  await page.getByRole('button', { name: 'Tiếp tục làm bài' }).click();
  await expect(page.locator('.result-hero')).toBeVisible();
  await page.getByRole('button', { name: 'Về thư viện', exact: true }).click();
  await page.locator('nav').getByRole('button', { name: 'Nạp đề riêng' }).click();
  const payload = { title: 'Security test', questions: [{ prompt: '<img src=x onerror="window.__injected=1"><script>window.__injected=1</script><svg onload="window.__injected=1"></svg>Safe text', options: ['A', 'B'], correct: null }] };
  await page.locator('input[type=file]').setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(payload)) });
  await page.locator('.import-question>summary').click();
  await expect(page.locator('.import-question .rich').first()).toContainText('Safe text');
  expect(await page.evaluate(() => window.__injected)).toBeUndefined();
  await expect(page.locator('.import-question .rich script')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Đáp án câu 1' }).selectOption('0');
  await expect(page.locator('.import-question>summary')).toContainText('Đáp án A');
});

test('PDF text import loads the bundled worker and recognizes questions and options', async ({ page, context }) => {
  const document = await context.newPage();
  await document.setContent('<html><body><h1>PDF sample</h1><p>Question 1. What is 2 + 2?</p><p>A. 3</p><p>B. 4</p><p>C. 5</p><p>D. 6</p></body></html>');
  const pdf = await document.pdf();
  await document.close();
  await page.goto('/');
  await page.locator('nav').getByRole('button', { name: 'Nạp đề riêng' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: pdf });
  await expect(page.getByRole('heading', { name: 'Kiểm tra đề vừa nạp' })).toBeVisible();
  await expect(page.locator('.import-question')).toHaveCount(1);
  await page.locator('.import-question>summary').click();
  await expect(page.locator('.preview-options>div')).toHaveCount(4);
  await expect(page.locator('.import-question .rich').first()).toContainText('What is 2 + 2?');
});

test('DOCX import loads the Word reader and extracts a keyed question', async ({ page }) => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  const lines = ['Đề DOCX', 'Câu 1. Kết quả của 2 + 2?', 'A. 3', 'B. 4', 'C. 5', 'D. 6', 'Đáp án: B'];
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map((s) => `<w:p><w:r><w:t>${s}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`);
  await page.goto('/');
  await page.locator('nav').getByRole('button', { name: 'Nạp đề riêng' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'sample.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: await zip.generateAsync({ type: 'nodebuffer' }) });
  await expect(page.getByRole('heading', { name: 'Kiểm tra đề vừa nạp' })).toBeVisible();
  await expect(page.locator('.import-question>summary')).toContainText('Đáp án B');
});
