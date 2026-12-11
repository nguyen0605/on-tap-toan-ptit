import Rich from './Rich';

export default function StudyNotes({ question }) {
  const { explanation, knowledge, calculator, correction } = question;
  return <div className="study-notes" aria-label="Giải thích và kiến thức">
    <div className="study-note"><strong>Giải thích</strong>{explanation ? <Rich html={explanation} /> : <p className="notes-empty">Đề riêng chưa có giải thích. Có thể bổ sung trong bước kiểm tra đề khi nạp file.</p>}</div>
    {knowledge && <div className="study-note"><strong>Cần nhớ</strong><Rich html={knowledge} /></div>}
    {calculator?.text && <div className="study-note calculator-note"><strong>Casio fx-580VN X</strong><Rich html={calculator.text} />{calculator.source && <a className="calculator-source" href={calculator.source} target="_blank" rel="noopener noreferrer">Hướng dẫn Casio</a>}</div>}
    {correction && <p className="correction-note">{correction}</p>}
  </div>;
}
