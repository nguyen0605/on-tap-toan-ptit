import { useState, useRef } from 'react';
import { UploadCloud, FileText, Download, CheckCircle2, Trash2 } from 'lucide-react';
import Modal from './Modal';
import Rich from './Rich';
import { importFile } from './import-file';
import { SUBJECTS, letter, escapeHtml, validateExam } from './exams';

const plain = (html) => new DOMParser().parseFromString(html, 'text/html').body.textContent;

export default function ImportModal({ onClose, onSave }) {
  const [exam, setExam] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  async function read(file) {
    if (!file) return;
    setBusy(true); setError(''); setFileName(file.name);
    try { setExam(await importFile(file)); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  function changeQuestion(i, patch) { setExam((prev) => ({ ...prev, questions: prev.questions.map((q, n) => n === i ? { ...q, ...patch } : q) })); }
  async function save() {
    setError(''); setBusy(true);
    try { await onSave({ ...validateExam(exam), id: `custom-${crypto.randomUUID()}`, duration: 45, custom: true }); }
    catch (e) { setError(`Chưa lưu được đề: ${e.message}`); setBusy(false); }
  }
  const missing = exam?.questions.filter((q) => q.correct === null).length;
  return <Modal title={exam ? 'Kiểm tra đề vừa nạp' : 'Thêm một đề, luyện nhiều lần'} onClose={onClose} wide={!!exam}>
    {!exam ? <>
      <p className="muted">Biến file đề của bạn thành bài trắc nghiệm. File được xử lý ngay trên thiết bị.</p>
      <div role="button" tabIndex={0} className={`dropzone ${dragging ? 'dragging' : ''}`} onClick={() => !busy && input.current.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!busy) input.current.click(); } }} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); if (!busy) read(e.dataTransfer.files[0]); }}>
        <span className="upload-icon"><UploadCloud size={32} /></span>
        <strong>{busy ? `Đang đọc ${fileName}…` : 'Kéo file vào đây hoặc chọn từ máy'}</strong>
        <span>HTML, JSON, TXT, DOCX, PDF văn bản · Tối đa 20 MB</span>
      </div>
      <input ref={input} type="file" accept=".html,.htm,.json,.txt,.docx,.pdf" hidden onChange={(e) => read(e.target.files[0])} aria-label="Chọn file đề" />
      <div className="import-guide"><FileText size={20} /><div><strong>Đề cần có câu hỏi và các phương án</strong><p>TXT, DOCX và PDF: dùng “Câu 1.”, “A.”, “B.”… Đáp án có thể ghi dưới mỗi câu hoặc ở cuối đề. PDF scan chưa được hỗ trợ; công thức trong PDF/Word cần kiểm tra lại sau khi đọc.</p><a className="text-link" href={`${import.meta.env.BASE_URL}de-mau.txt`} download><Download size={15} /> Tải file mẫu</a></div></div>
    </> : <>
      <div className="notice success"><CheckCircle2 size={20} /><span>Đã nhận diện {exam.questions.length} câu hỏi từ <strong>{fileName}</strong>. Kiểm tra nội dung trước khi lưu.</span></div>
      <div className="form-grid"><label>Tên đề<input value={exam.title} maxLength={160} onChange={(e) => setExam({ ...exam, title: e.target.value })} /></label><label>Môn học<select value={exam.subject} onChange={(e) => setExam({ ...exam, subject: e.target.value })}>{Object.entries(SUBJECTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label></div>
      {!!missing && <p className="notice">{missing} câu chưa có đáp án. Bạn có thể bổ sung bên dưới; câu chưa có đáp án sẽ không được chấm điểm.</p>}
      <div className="import-questions">{exam.questions.map((q, i) => <details key={q.id || i} className="import-question"><summary>Câu {i + 1}<span>{q.correct === null ? 'Chưa có đáp án' : `Đáp án ${letter(q.correct)}`}</span></summary>
        <Rich html={q.prompt} />
        <div className="preview-options">{q.options.map((o, j) => <div key={j}><b>{letter(j)}.</b><Rich html={o} /></div>)}</div>
        <label>Đáp án đúng<select aria-label={`Đáp án câu ${i + 1}`} value={q.correct ?? ''} onChange={(e) => changeQuestion(i, { correct: e.target.value === '' ? null : Number(e.target.value) })}><option value="">Chưa xác định</option>{q.options.map((_, j) => <option key={j} value={j}>{letter(j)}</option>)}</select></label>
        <details className="edit-text"><summary>Giải thích, kiến thức và Casio (tùy chọn)</summary><p className="muted">Mỗi mục nên dùng 1–2 câu ngắn. Hỗ trợ công thức $LaTeX$.</p><label>Giải thích<textarea aria-label={`Giải thích câu ${i + 1}`} value={plain(q.explanation || '')} onChange={(e) => changeQuestion(i, { explanation: escapeHtml(e.target.value).replace(/\n/g, '<br>') })} /></label><label>Kiến thức cần nhớ<textarea aria-label={`Kiến thức câu ${i + 1}`} value={plain(q.knowledge || '')} onChange={(e) => changeQuestion(i, { knowledge: escapeHtml(e.target.value).replace(/\n/g, '<br>') })} /></label><label>Cách bấm Casio fx-580VN X<textarea aria-label={`Casio câu ${i + 1}`} value={plain(q.calculator?.text || '')} onChange={(e) => changeQuestion(i, { calculator: e.target.value ? { ...q.calculator, text: escapeHtml(e.target.value).replace(/\n/g, '<br>') } : null })} /></label></details>
        <details className="edit-text"><summary>Sửa nội dung câu hỏi / phương án</summary><p className="muted">Chỉ sửa khi nội dung nhận diện chưa đúng. Ô đã sửa được lưu dưới dạng văn bản; hỗ trợ công thức $LaTeX$.</p><label>Nội dung câu hỏi<textarea defaultValue={plain(q.prompt)} onChange={(e) => changeQuestion(i, { prompt: escapeHtml(e.target.value).replace(/\n/g, '<br>') })} /></label>{q.options.map((o, j) => <label key={j}>Phương án {letter(j)}<textarea defaultValue={plain(o)} onChange={(e) => changeQuestion(i, { options: q.options.map((old, n) => n === j ? escapeHtml(e.target.value).replace(/\n/g, '<br>') : old) })} /></label>)}</details>
        <button className="text-button danger" disabled={exam.questions.length === 1} onClick={() => setExam({ ...exam, questions: exam.questions.filter((_, n) => n !== i) })}><Trash2 size={15} /> Bỏ câu này</button>
      </details>)}</div>
      <div className="modal-actions"><button className="button secondary" disabled={busy} onClick={() => setExam(null)}>Chọn file khác</button><button className="button primary" disabled={busy || !exam.title.trim()} onClick={save}>{busy ? 'Đang lưu…' : `Lưu ${exam.questions.length} câu vào thư viện`}</button></div>
    </>}
    {error && <p className="notice error" role="alert">{error}</p>}
    <p className="privacy-note">Đề riêng chỉ lưu trên trình duyệt này. Xuất file JSON từ thư viện để chia sẻ với bạn bè.</p>
  </Modal>;
}
