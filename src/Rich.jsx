import { useEffect, useMemo, useRef, useId } from 'react';
import DOMPurify from 'dompurify';
import renderMathInElement from 'katex/contrib/auto-render';
import 'katex/dist/katex.min.css';

export default function Rich({ html, className = '' }) {
  const ref = useRef(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clean = useMemo(() => {
    const fragment = DOMPurify.sanitize(String(html || ''), {
      // `use` is required by MathJax's local glyph cache; URL attributes are
      // restricted to fragment references below, before inserting into the DOM.
      ADD_TAGS: ['mjx-container', 'mjx-assistive-mml', 'use'], ADD_ATTR: ['jax', 'display'],
      FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'object', 'embed', 'foreignObject'],
      FORBID_ATTR: ['tabindex', 'srcset'], RETURN_DOM_FRAGMENT: true,
    });
    fragment.querySelectorAll('*').forEach((el) => {
      const id = el.getAttribute('id');
      if (id) el.setAttribute('id', `${uid}-${id}`);
      for (const attr of ['href', 'xlink:href', 'src']) {
        const value = el.getAttribute(attr);
        if (!value) continue;
        if (value.startsWith('#')) el.setAttribute(attr, `#${uid}-${value.slice(1)}`);
        else if (!(el.tagName.toLowerCase() === 'img' && attr === 'src' && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(value))) el.removeAttribute(attr);
      }
      if (el.hasAttribute('style')) {
        const align = el.style.verticalAlign;
        el.removeAttribute('style');
        if (/^-?[\d.]+(px|em|ex)$/.test(align)) el.style.verticalAlign = align;
      }
    });
    const div = document.createElement('div'); div.append(fragment); return div.innerHTML;
  }, [html, uid]);
  useEffect(() => {
    if (ref.current && !ref.current.querySelector('mjx-container')) renderMathInElement(ref.current, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }, { left: '$', right: '$', display: false }], throwOnError: false, trust: false, maxExpand: 1000 });
  }, [clean]);
  return <div ref={ref} className={`rich ${className}`} dangerouslySetInnerHTML={{ __html: clean }} />;
}
