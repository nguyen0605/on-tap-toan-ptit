import { DOMParser } from 'linkedom';
import { createHash } from 'node:crypto';

function math(node) {
  if (node.nodeType === 3) return node.textContent;
  const c = [...node.childNodes].map(math);
  switch (node.localName) {
    case 'mfrac': return `(${c[0]})/(${c[1]})`;
    case 'msup': return `(${c[0]})^(${c[1]})`;
    case 'msub': return `${c[0]}_{${c[1]}}`;
    case 'msubsup': return `${c[0]}_{${c[1]}}^${c[2]}`;
    case 'msqrt': return `√(${c.join('')})`;
    case 'mroot': return `root[${c[1]}](${c[0]})`;
    case 'mover': return `overline(${c[0]})`;
    default: return c.join('');
  }
}

export function sourceText(html) {
  const doc = new DOMParser().parseFromString(`<html><body>${html}</body></html>`, 'text/html');
  for (const el of doc.querySelectorAll('mjx-container')) el.replaceWith(doc.createTextNode(` ${math(el.querySelector('math') || el)} `));
  return doc.body.textContent.replace(/\s+/g, ' ').trim();
}
export const signature = (prompt) => sourceText(prompt).replace(/[\d.,]+/g, '#');
export const fingerprint = (q) => createHash('sha256').update(JSON.stringify([q.prompt, q.options, q.correct])).digest('hex').slice(0, 24);
