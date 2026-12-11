import { useState, useEffect, useRef } from 'react';
import { BookOpen, Clock3, Flag, Check, ChevronLeft, ChevronRight, RotateCcw, Home, CheckCircle2, XCircle, Trophy } from 'lucide-react';
import { letter, scoreExam } from './exams';
import Modal from './Modal';
import Rich from './Rich';

const formatTime = (ms) => { const seconds = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; };

export default function Quiz({ exam, initial, onProgress, onComplete, onExit, onRetry }) {
  const [run, setRun] = useState(initial);
  const [now, setNow] = useState(Date.now());
  const [confirm, setConfirm] = useState(false);
  const [filter, setFilter] = useState('all');
  const finished = useRef(!!initial.completed);
  const notified = useRef(false);
  const questions = run.order.map((id) => exam.questions.find((q) => q.id === id)).filter(Boolean);
  const index = Math.min(run.current, questions.length - 1);
  const q = questions[index];
  const result = scoreExam(questions, run.answers);
  const marked = run.flagged || [];
  const patch = (p) => setRun((r) => ({ ...r, ...p }));
  const finish = () => {
    if (finished.current) return;
    finished.current = true; setConfirm(false);
    setRun((r) => ({ ...r, completed: true, submittedAt: Date.now() }));
    window.scrollTo(0, 0);
  };
  useEffect(() => { onProgress(run); }, [run]);
  useEffect(() => {
    if (run.completed && !notified.current) { notified.current = true; onComplete(run, result); }
  }, [run.completed]);
  useEffect(() => {
    if (run.completed) return;
    const tick = () => { setNow(Date.now()); if (run.deadline && Date.now() >= run.deadline) finish(); };
    tick(); const timer = setInterval(tick, 1000);
    const onVisible = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [run.completed, run.deadline]);

  if (run.completed) {
    const wrong = questions.filter((q) => q.correct !== null && run.answers[q.id] !== q.correct);
    const review = questions.filter((q) => filter === 'all' || (filter === 'wrong' ? q.correct !== null && run.answers[q.id] !== q.correct : run.answers[q.id] === undefined));
    return <main className="wrap result-page">
      <button className="back-link" onClick={onExit}><ChevronLeft size={17} /> Về thư viện</button>
      <section className="result-hero"><div className="trophy"><Trophy size={32} /></div><p className="eyebrow">BÀI LÀM ĐÃ HOÀN THÀNH</p><h1>Mỗi lần luyện, một bước tiến.</h1><p className="muted">{exam.title}</p><div className="score"><strong>{result.score ?? '—'}</strong><span>/ 10 điểm</span></div><p>{result.correct}/{result.keyed} câu có đáp án đúng · Đã trả lời {result.answered}/{result.total} câu</p>{result.keyed < result.total && <p className="notice">{result.total - result.keyed} câu chưa có đáp án được loại khỏi điểm số.</p>}<div className="result-stats"><div><strong>{result.correct}</strong><span>Trả lời đúng</span></div><div><strong>{wrong.length}</strong><span>Cần ôn lại</span></div><div><strong>{formatTime((run.submittedAt || now) - run.started)}</strong><span>Thời gian làm</span></div></div><div className="result-actions"><button className="button primary" onClick={() => onRetry(exam, run.order)}><RotateCcw size={17} /> Làm lại đề</button>{!!wrong.length && <button className="button secondary" onClick={() => onRetry(exam, wrong.map((q) => q.id))}>Luyện {wrong.length} câu chưa đúng</button>}<button className="button secondary" onClick={onExit}><Home size={17} /> Thư viện</button></div></section>
      <div className="section-heading"><div><p className="eyebrow">HIỂU LẠI ĐỂ NHỚ LÂU HƠN</p><h2>Xem lại bài làm</h2></div><select aria-label="Lọc câu xem lại" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Tất cả câu hỏi</option><option value="wrong">Câu chưa đúng</option><option value="unanswered">Câu bỏ trống</option></select></div>
      <div className="review-list">{review.map((q) => <article key={q.id} className="review-card"><div className="review-heading"><strong>Câu {questions.indexOf(q) + 1}</strong>{q.correct === null ? <span>Chưa có đáp án</span> : run.answers[q.id] === q.correct ? <span className="correct-label"><CheckCircle2 size={17} /> Chính xác</span> : <span className="wrong-label"><XCircle size={17} /> {run.answers[q.id] === undefined ? 'Bỏ trống' : 'Chưa đúng'}</span>}</div><Rich html={q.prompt} /><div className="answers">{q.options.map((o, j) => <div key={j} className={`answer ${q.correct === j ? 'correct' : run.answers[q.id] === j ? 'incorrect' : ''}`}><span className="answer-letter">{letter(j)}</span><Rich html={o} /><span className="answer-state">{q.correct === j ? <Check size={18} /> : run.answers[q.id] === j ? <XCircle size={18} /> : null}</span></div>)}</div>{q.explanation && <div className="explanation"><b>Giải thích</b><Rich html={q.explanation} /></div>}</article>)}{!review.length && <div className="empty-state"><CheckCircle2 size={30} /><h3>Không có câu hỏi trong mục này</h3></div>}</div>
    </main>;
  }
  const selected = run.answers[q.id];
  const checked = run.checked?.[q.id];
  return <main className="wrap quiz-page">
    <div className="quiz-top"><button className="back-link" onClick={onExit}><ChevronLeft size={17} /> Lưu & về thư viện</button><div className={`timer ${run.deadline && run.deadline - now < 60000 ? 'urgent' : ''}`}><Clock3 size={17} />{run.deadline ? formatTime(run.deadline - now) : formatTime(now - run.started)}<span>{run.deadline ? 'còn lại' : 'đã làm'}</span></div></div>
    <div className="quiz-title"><p className="eyebrow">{run.mode === 'practice' ? 'LUYỆN TỪNG CÂU' : 'THI THỬ'} · {questions.length} CÂU HỎI</p><h1>{exam.title}</h1></div>
    <div className="quiz-layout"><section className="question-card" aria-label={`Câu hỏi ${index + 1}`}><div className="question-heading"><span>Câu {index + 1}<small> / {questions.length}</small></span><button className={`flag-button ${marked.includes(q.id) ? 'flagged' : ''}`} aria-pressed={marked.includes(q.id)} onClick={() => patch({ flagged: marked.includes(q.id) ? marked.filter((id) => id !== q.id) : [...marked, q.id] })}><Flag size={17} />{marked.includes(q.id) ? 'Đã đánh dấu' : 'Đánh dấu'}</button></div>
      <Rich html={q.prompt} className="question-prompt" />
      <div className="answers" role="radiogroup" aria-label={`Phương án câu ${index + 1}`}>{q.options.map((o, j) => <button key={j} role="radio" aria-checked={selected === j} disabled={!!checked} className={`answer ${selected === j ? 'selected' : ''} ${checked && q.correct === j ? 'correct' : ''} ${checked && selected === j && q.correct !== j && q.correct !== null ? 'incorrect' : ''}`} onClick={() => patch({ answers: { ...run.answers, [q.id]: j } })}><span className="answer-letter">{letter(j)}</span><Rich html={o} /><span className="answer-state">{checked && q.correct === j ? <Check size={19} /> : selected === j ? <span className="selected-dot" /> : null}</span></button>)}</div>
      {checked && <div className={`feedback ${q.correct !== null && selected !== q.correct ? 'wrong' : ''}`} role="status">{q.correct === null ? 'Câu này chưa có đáp án để đối chiếu.' : selected === q.correct ? 'Chính xác! Tiếp tục giữ nhịp nhé.' : `Đáp án đúng là ${letter(q.correct)}. Bạn có thể ôn lại câu này sau khi nộp bài.`}{q.explanation && <Rich html={q.explanation} />}</div>}
      <div className="question-controls"><button className="button secondary" disabled={index === 0} onClick={() => patch({ current: index - 1 })}><ChevronLeft size={17} /> Câu trước</button><div>{run.mode === 'practice' && !checked && <button className="button secondary" disabled={selected === undefined} onClick={() => patch({ checked: { ...run.checked, [q.id]: true } })}>Kiểm tra</button>}{index < questions.length - 1 ? <button className="button primary" onClick={() => patch({ current: index + 1 })}>Câu tiếp <ChevronRight size={17} /></button> : <button className="button primary" onClick={() => setConfirm(true)}>Nộp bài</button>}</div></div>
    </section><aside className="question-sidebar"><div className="sidebar-heading"><BookOpen size={19} /><h2>Phiếu trả lời</h2></div><div className="progress-caption"><strong>{result.answered}/{questions.length}</strong><span>câu đã trả lời</span></div><progress value={result.answered} max={questions.length} /><div className="question-grid">{questions.map((item, i) => <button aria-label={`Đến câu ${i + 1}`} aria-current={index === i ? 'step' : undefined} key={item.id} className={`${run.answers[item.id] !== undefined ? 'answered' : ''} ${marked.includes(item.id) ? 'flagged' : ''} ${index === i ? 'current' : ''}`} onClick={() => patch({ current: i })}>{i + 1}</button>)}</div><div className="grid-legend"><span><i className="legend-answered" /> Đã trả lời</span><span><i className="legend-flagged" /> Đánh dấu</span></div><button className="button primary full" onClick={() => setConfirm(true)}>Nộp bài & xem kết quả</button><p className="autosave"><CheckCircle2 size={14} /> Tiến độ được lưu trên trình duyệt</p></aside></div>
    {confirm && <Modal title="Bạn đã sẵn sàng nộp bài?" onClose={() => setConfirm(false)}><p>Đã trả lời <strong>{result.answered}/{questions.length}</strong> câu hỏi.{result.answered < questions.length && ` Còn ${questions.length - result.answered} câu chưa trả lời.`}</p>{!!marked.length && <p className="muted">Bạn đã đánh dấu {marked.length} câu để xem lại.</p>}<div className="modal-actions"><button className="button secondary" onClick={() => setConfirm(false)}>Tiếp tục làm</button><button className="button primary" onClick={finish}>Xác nhận nộp bài</button></div></Modal>}
  </main>;
}
