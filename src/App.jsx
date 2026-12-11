import { useState, useEffect } from 'react';
import { BookOpen, Upload, Search, Clock3, FileText, Download, Trash2, History, CheckCircle2, ChevronRight, FolderOpen, Calculator, ChartNoAxesCombined, X, Play, Library, Shuffle } from 'lucide-react';
import { SUBJECTS, shuffle } from './exams';
import { loadCustom, saveCustom, readSmall, writeSmall, download } from './storage';
import ImportModal from './ImportModal';
import Modal from './Modal';
import Quiz from './Quiz';

export default function App() {
  const [manifest, setManifest] = useState([]);
  const [custom, setCustom] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [upload, setUpload] = useState(false);
  const [setup, setSetup] = useState(null);
  const [mode, setMode] = useState('practice');
  const [minutes, setMinutes] = useState(45);
  const [random, setRandom] = useState(false);
  const [active, setActive] = useState(null);
  const [resume, setResume] = useState(() => readSmall('quiz-progress-v1', null));
  const [history, setHistory] = useState(() => readSmall('quiz-history-v1', []));
  const [showHistory, setShowHistory] = useState(false);
  const [remove, setRemove] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.allSettled([fetch(`${import.meta.env.BASE_URL}exams/manifest.json`).then((r) => { if (!r.ok) throw new Error('Không tải được thư viện đề.'); return r.json(); }), loadCustom()]).then(([library, local]) => {
      if (ignore) return;
      if (library.status === 'fulfilled') setManifest(library.value); else setError(library.reason.message);
      if (local.status === 'fulfilled') setCustom(local.value); else setError('Trình duyệt không cho phép lưu đề riêng. Các đề có sẵn vẫn dùng được.');
      setLoading(false);
    });
    return () => { ignore = true; };
  }, []);
  async function getExam(meta) {
    if (meta.questions) return meta;
    const local = custom.find((e) => e.id === meta.id);
    if (local) return local;
    const entry = manifest.find((e) => e.id === meta.id);
    if (!entry) throw new Error('Đề không còn trong thư viện. Hãy nạp lại file đề riêng.');
    const response = await fetch(`${import.meta.env.BASE_URL}${entry.file}`);
    if (!response.ok) throw new Error('Không tải được đề. Hãy kiểm tra kết nối và thử lại.');
    return response.json();
  }
  async function prepare(meta, order) {
    if (busy) return;
    setBusy(true); setError('');
    try { const exam = await getExam(meta); setSetup({ exam, order }); setMinutes(exam.duration || 45); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  function start() {
    const { exam } = setup;
    const order = setup.order || exam.questions.map((q) => q.id);
    const started = Date.now();
    const run = { examId: exam.id, title: exam.title, order: random ? shuffle(order) : order, answers: {}, checked: {}, flagged: [], current: 0, started, mode, deadline: mode === 'exam' ? started + Number(minutes) * 60000 : null, completed: false };
    setActive({ exam, run }); setResume(run); writeSmall('quiz-progress-v1', run); setSetup(null); window.scrollTo(0, 0);
  }
  async function continueRun(run) {
    setBusy(true); setError('');
    try { const exam = await getExam({ id: run.examId }); setActive({ exam, run }); setShowHistory(false); window.scrollTo(0, 0); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  function progress(run) {
    if (run.completed) {
      if (readSmall('quiz-progress-v1', null)?.started === run.started) { writeSmall('quiz-progress-v1', null); setResume(null); }
    } else { setResume(run); if (!writeSmall('quiz-progress-v1', run)) setError('Không lưu được tiến độ vì bộ nhớ trình duyệt đã đầy.'); }
  }
  function complete(run, result) {
    setHistory((old) => {
      if (old.some((h) => h.run.started === run.started)) return old;
      const next = [{ run, result, title: active.exam.title, subject: active.exam.subject }, ...old].slice(0, 50);
      writeSmall('quiz-history-v1', next); return next;
    });
  }
  async function addExam(exam) { const next = [exam, ...custom]; await saveCustom(next); setCustom(next); setUpload(false); setTab('custom'); setQuery(''); setNotice('Đã thêm đề vào thư viện riêng. Bạn có thể bắt đầu luyện ngay.'); }
  async function deleteExam() {
    try { const next = custom.filter((e) => e.id !== remove.id); await saveCustom(next); setCustom(next); if (resume?.examId === remove.id) { setResume(null); writeSmall('quiz-progress-v1', null); } setRemove(null); }
    catch { setError('Không xóa được đề. Vui lòng thử lại.'); }
  }
  async function share() {
    try { await navigator.clipboard.writeText(window.location.href.split('#')[0]); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setNotice(`Link chia sẻ: ${window.location.href.split('#')[0]}`); }
  }
  const all = [...manifest, ...custom.map((e) => ({ ...e, count: e.questions.length }))];
  const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  const filtered = all.filter((e) => (tab === 'all' || (tab === 'custom' ? e.custom : e.subject === tab)) && normalize(`${e.title} ${SUBJECTS[e.subject]}`).includes(normalize(query)));
  const total = manifest.reduce((n, e) => n + e.count, 0);
  return <>
    <header className="site-header"><div className="wrap nav"><button className="brand" onClick={() => { setActive(null); setShowHistory(false); }} aria-label="Ôn tập — về thư viện"><span className="brand-icon"><BookOpen size={23} /></span><span>ôn tập<span className="brand-period">.</span></span><span className="brand-divider" /><small>HỌC MỖI NGÀY</small></button><nav aria-label="Điều hướng chính"><button className={!active ? 'nav-active' : ''} onClick={() => { setActive(null); setShowHistory(false); }}><Library size={17} /><span>Thư viện đề</span></button><button onClick={() => setShowHistory(true)}><History size={17} /><span>Lịch sử</span></button><button className="nav-upload" onClick={() => setUpload(true)}><Upload size={17} /><span>Nạp đề riêng</span></button></nav></div></header>
    {error && <div className="wrap"><div className="notice error" role="alert">{error}<button className="icon-button" aria-label="Đóng thông báo lỗi" onClick={() => setError('')}><X size={16} /></button></div></div>}
    {notice && <div className="wrap"><div className="notice success" role="status">{notice}<button className="icon-button" aria-label="Đóng thông báo" onClick={() => setNotice('')}><X size={16} /></button></div></div>}
    {active ? <Quiz key={active.run.started} exam={active.exam} initial={active.run} onProgress={progress} onComplete={complete} onExit={() => { setActive(null); window.scrollTo(0, 0); }} onRetry={(exam, order) => prepare(exam, order)} /> : <>
      <section className="hero"><div className="wrap hero-inner"><div className="hero-copy"><p className="eyebrow"><span className="little-line" /> GÓC ÔN TẬP CỦA CHÚNG MÌNH</p><h1>Luyện từng câu.<br /><em>Vững từng bước.</em></h1><p>Một nơi để ôn Giải tích và Xác suất thống kê.<br className="desktop-break" /> Chọn đề, thử sức và hiểu rõ hơn sau mỗi lần làm.</p><div className="hero-actions"><a className="button light" href="#library"><BookOpen size={18} /> Bắt đầu ôn tập</a><span>Miễn phí · Không cần tài khoản</span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><span className="math math-integral">∫</span><span className="math math-probability">P(A)</span><span className="math math-sigma">Σ</span><span className="math math-infinity">∞</span><div className="art-note"><span className="art-check"><CheckCircle2 size={24} /></span><div><strong>Tiến bộ mỗi ngày</strong><span>Bắt đầu từ một câu hỏi.</span></div></div><span className="art-spark">✳</span></div></div><div className="wrap hero-stats"><div><strong>{manifest.length || '17'}</strong><span>đề ôn tập</span></div><div><strong>{total || '600'}</strong><span>câu trắc nghiệm</span></div><div><strong>02</strong><span>môn học</span></div><div className="stat-note"><CheckCircle2 size={19} /><span>Chấm điểm ngay sau khi làm</span></div></div></section>
      <main className="wrap library-main" id="library">
        {resume && !resume.completed && <div className="resume-banner"><div className="resume-icon"><Play size={21} /></div><div><strong>Bài làm của bạn đang chờ</strong><p>{resume.title} · {Object.keys(resume.answers).length}/{resume.order.length} câu đã làm</p></div><button className="button primary" disabled={busy} onClick={() => continueRun(resume)}>Tiếp tục làm bài</button></div>}
        <div className="section-heading"><div><p className="eyebrow">CHỌN MỘT ĐỀ, BẮT ĐẦU THÔI</p><h2>Thư viện đề ôn tập<span className="count-badge">{all.length}</span></h2></div><label className="search-box"><Search size={18} /><input aria-label="Tìm đề theo tên hoặc mã" placeholder="Tìm tên đề, mã đề…" value={query} onChange={(e) => setQuery(e.target.value)} />{query && <button className="icon-button" aria-label="Xóa tìm kiếm" onClick={() => setQuery('')}><X size={16} /></button>}</label></div>
        <div className="library-toolbar"><div className="tabs" role="tablist" aria-label="Lọc môn học">{[['all', 'Tất cả', all.length], ['calculus', 'Giải tích 1', all.filter((e) => e.subject === 'calculus').length], ['probability', 'Xác suất thống kê', all.filter((e) => e.subject === 'probability').length], ['custom', 'Đề của tôi', custom.length]].map(([value, label, count]) => <button key={value} role="tab" aria-selected={tab === value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>{label}<span>{count}</span></button>)}</div><span className="library-note">{filtered.length} đề sẵn sàng để luyện</span></div>
        {loading ? <div className="empty-state"><div className="spinner" /><p>Đang mở thư viện đề…</p></div> : !filtered.length ? <div className="empty-state"><FolderOpen size={38} /><h3>{tab === 'custom' && !query ? 'Thư viện riêng bắt đầu từ đề của bạn' : 'Chưa tìm thấy đề phù hợp'}</h3><p>{query ? 'Thử tìm mã đề khác hoặc đổi môn học.' : 'Nạp file đề để tạo bài trắc nghiệm và luyện theo cách của mình.'}</p>{!query && <button className="button primary" onClick={() => setUpload(true)}><Upload size={17} /> Nạp đề đầu tiên</button>}</div> : <div className="exam-grid">{filtered.map((exam, i) => {
          const attempts = history.filter((h) => h.run.examId === exam.id);
          const Icon = exam.subject === 'calculus' ? Calculator : exam.subject === 'probability' ? ChartNoAxesCombined : FileText;
          return <article className={`exam-card ${exam.subject}`} key={exam.id}><div className="card-top"><span className="subject-label"><Icon size={15} />{SUBJECTS[exam.subject]}</span><span className="card-origin">{exam.custom ? 'Đề riêng' : 'APMATHS'}</span></div><div className="card-content"><span className="exam-symbol" aria-hidden="true">{exam.subject === 'calculus' ? '∫' : exam.subject === 'probability' ? 'P' : '?'}</span><div><h3>{exam.custom ? exam.title : `Đề ôn tập ${exam.code}`}</h3><p>{exam.custom ? 'Nội dung do bạn tự nạp' : 'Ôn tập kiến thức toàn môn'}</p></div></div><div className="card-meta"><span><FileText size={15} />{exam.count} câu hỏi</span><span><Clock3 size={15} />{exam.duration || 45} phút thi thử</span></div><div className="card-bottom"><span className={`attempt-status ${attempts.length ? 'done' : ''}`}>{attempts.length ? <><CheckCircle2 size={14} />Đã làm {attempts.length} lần · Gần nhất {attempts[0].result.score ?? '—'}/10</> : 'Sẵn sàng cho lần thử đầu tiên'}</span><div className="card-buttons">{exam.custom && <><button className="icon-button" aria-label={`Xuất đề ${exam.title}`} title="Xuất JSON để chia sẻ" onClick={() => download(`${exam.id}.json`, JSON.stringify(exam, null, 2))}><Download size={16} /></button><button className="icon-button" aria-label={`Xóa đề ${exam.title}`} title="Xóa đề riêng" onClick={() => setRemove(exam)}><Trash2 size={16} /></button></>}<button className="start-button" disabled={busy} onClick={() => prepare(exam)} aria-label={`Làm bài ${exam.code || exam.title}`}>Làm bài <ChevronRight size={16} /></button></div></div></article>;
        })}</div>}
        <section className="upload-banner"><span className="banner-icon"><Upload size={27} /></span><div><p className="eyebrow">ĐỀ CỦA BẠN, CÁCH HỌC CỦA BẠN</p><h2>Có đề mới? Thêm vào đây.</h2><p>Nạp file, kiểm tra câu hỏi và bắt đầu luyện trong vài bước.</p></div><button className="button secondary" onClick={() => setUpload(true)}><Upload size={17} /> Nạp đề riêng</button></section>
      </main>
    </>}
    <footer className="wrap site-footer"><div><BookOpen size={18} /><span>ôn tập.</span><small>Một chút mỗi ngày, một bước vững hơn.</small></div><button className="text-button" onClick={share}>{copied ? 'Đã sao chép liên kết!' : 'Chia sẻ với bạn bè'}</button></footer>
    {upload && <ImportModal onClose={() => setUpload(false)} onSave={addExam} />}
    {setup && <Modal title="Sẵn sàng cho buổi ôn tập?" onClose={() => setSetup(null)}><p className="setup-exam">{setup.exam.title}</p><p className="muted">{SUBJECTS[setup.exam.subject]} · {setup.order?.length || setup.exam.questions.length} câu hỏi</p><div className="mode-options"><button className={mode === 'practice' ? 'mode active' : 'mode'} onClick={() => setMode('practice')}><BookOpen size={23} /><strong>Luyện từng câu</strong><span>Kiểm tra đáp án từng câu, không giới hạn thời gian.</span></button><button className={mode === 'exam' ? 'mode active' : 'mode'} onClick={() => setMode('exam')}><Clock3 size={23} /><strong>Thi thử</strong><span>Đếm ngược thời gian, xem kết quả sau khi nộp bài.</span></button></div>{mode === 'exam' && <label>Thời gian làm bài (phút)<input type="number" min="1" max="180" value={minutes} onChange={(e) => setMinutes(e.target.value)} /></label>}<label className="checkbox"><input type="checkbox" checked={random} onChange={(e) => setRandom(e.target.checked)} /><Shuffle size={17} /> Xáo trộn thứ tự câu hỏi</label>{resume && <p className="notice">Bắt đầu bài mới sẽ thay thế tiến độ bài đang làm.</p>}<button className="button primary full" disabled={mode === 'exam' && (!Number.isInteger(Number(minutes)) || Number(minutes) < 1 || Number(minutes) > 180)} onClick={start}><Play size={17} /> Bắt đầu làm bài</button></Modal>}
    {showHistory && <Modal title="Nhìn lại hành trình ôn tập" onClose={() => setShowHistory(false)} wide>{!history.length ? <div className="empty-state"><History size={35} /><h3>Bài làm đầu tiên đang chờ bạn</h3><p>Hoàn thành một đề để xem kết quả và tiến bộ ở đây.</p></div> : <><p className="muted">Lưu tối đa 50 bài gần nhất trên trình duyệt này.</p><div className="history-list">{history.map((h) => <button key={h.run.started} onClick={() => continueRun(h.run)} disabled={busy}><span><strong>{h.title}</strong><small>{new Date(h.run.submittedAt).toLocaleString('vi-VN')} · {h.result.correct}/{h.result.keyed} câu đúng</small></span><b>{h.result.score ?? '—'}<small>/10</small></b><ChevronRight size={18} /></button>)}</div></>}</Modal>}
    {remove && <Modal title="Xóa đề khỏi thư viện riêng?" onClose={() => setRemove(null)}><p>Đề “{remove.title}” sẽ được xóa khỏi trình duyệt này. Bạn có thể xuất file JSON trước khi xóa để giữ bản sao.</p><div className="modal-actions"><button className="button secondary" onClick={() => setRemove(null)}>Giữ lại</button><button className="button danger-fill" onClick={deleteExam}>Xóa đề</button></div></Modal>}
  </>;
}
