import { calc } from '../content/calculator.mjs';

const num = (s) => Number(s.replace(',', '.'));
const decimal = (n) => n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
const choose = (n, k) => { let value = 1; for (let i = 1; i <= k; i++) value *= (n - i + 1) / i; return value; };
const valuePattern = '(\\d+(?:[.,]\\d+)?)';
const after = (text, label) => text.match(new RegExp(label + '\\s*' + valuePattern))?.[1];

// Insert the actual parameters of already-audited built-in questions. These
// routines are build-time only and never infer a solution for an unknown upload.
export function personalizeGuide(guide, text) {
  const numbers = (text.match(/\d+(?:[.,]\d+)?/g) || []).map(num);
  const basic = (expression) => calc(`MENU → Calculate; nhập ${expression} → =.`);
  switch (guide.key) {
    case 'p-3.0': {
      let R, B, m, k;
      if (text.includes('thẻ')) { const [total, red, blue, take, need] = numbers; [R, B, m, k] = [red, blue, take, need]; if (R + B !== total) throw new Error('Số thẻ không khớp'); }
      else if (text.startsWith('Kho')) { const [total, red, take, need] = numbers; [R, B, m, k] = [red, total - red, take, need]; }
      else [R, B, m, k] = numbers;
      const answer = choose(R, k) * choose(B, m - k) / choose(R + B, m);
      return { ...guide, explanation: `Chọn ${k} trong ${R} phần tử loại cần lấy và ${m - k} trong ${B} phần tử còn lại; P=C(${R},${k})·C(${B},${m - k})/C(${R + B},${m})≈${decimal(answer)}.`, calculator: calc(`MENU → Calculate; nhập (${R} nCr ${k})×(${B} nCr ${m - k})÷(${R + B} nCr ${m}) → =; nCr: SHIFT ÷.`, 'combination') };
    }
    case 'p-3.2': {
      let n, p, k;
      const distribution = text.match(/B\((\d+),(\d+(?:\.\d+)?)\)/);
      if (distribution) { n = Number(distribution[1]); p = Number(distribution[2]); k = Number(after(text, 'P\\(X=')); }
      else [n, p, k] = numbers;
      const answer = choose(n, k) * p ** k * (1 - p) ** (n - k);
      return { ...guide, explanation: `X∼B(${n};${p}); P(X=${k})=C(${n},${k})·${p}^${k}·(1−${p})^${n - k}≈${decimal(answer)}.`, calculator: calc(`MENU → Distribution → Binomial PD → Variable; nhập x=${k}, N=${n}, p=${p} → =.`, 'distribution') };
    }
    case 'p-4.3': {
      let w, p1, p2;
      if (text.includes('%')) { w = 0.62; p1 = 0.03; p2 = 0.07; }
      else [w, p1, p2] = numbers;
      const expression = `${w}×${p1}+(1−${w})×${p2}`;
      return { ...guide, explanation: `Theo xác suất toàn phần: P(lỗi)=${expression}=${decimal(w * p1 + (1 - w) * p2)}.`, calculator: basic(expression) };
    }
    case 'p-4.4': {
      const [p, n] = numbers;
      return { ...guide, explanation: `Không có lỗi có xác suất (1−${p})^${n}; ít nhất một lỗi: 1−(1−${p})^${n}≈${decimal(1 - (1 - p) ** n)}.`, calculator: basic(`1−(1−${p})^${n}`) };
    }
    case 'p-22.3': {
      const [p, n] = numbers;
      const expression = `√(${p}×(1−${p})÷${n})`;
      return { ...guide, explanation: `SE(p̂)=√[${p}·(1−${p})/${n}]≈${decimal(Math.sqrt(p * (1 - p) / n))}.`, calculator: basic(expression) };
    }
    case 'p-26.1': {
      const p0 = num(after(text, 'p='));
      const n = Number(text.match(/n=(\d+)/)?.[1] || text.match(/(\d+) quan sát/)?.[1]);
      const successes = Number(text.match(/số thành công (\d+)/)?.[1] || text.match(/(\d+) thành công/)?.[1]);
      const z = (successes / n - p0) / Math.sqrt(p0 * (1 - p0) / n);
      return { ...guide, explanation: `p̂=${successes}/${n}; Z=(p̂−${p0})/√[${p0}·(1−${p0})/${n}]≈${decimal(z)}.`, calculator: basic(`(${successes}÷${n}−${p0})÷√(${p0}×(1−${p0})÷${n})`) };
    }
    case 'p-26.4': {
      const [n, sum] = numbers;
      return { ...guide, explanation: `Ước lượng kỳ vọng bằng trung bình mẫu: x̄=${sum}/${n}=${decimal(sum / n)}.`, calculator: basic(`${sum}÷${n}`) };
    }
    case 'p-26.2': {
      const [lower, upper] = numbers;
      return { ...guide, explanation: `Tâm khoảng là (${lower}+${upper})/2=${decimal((lower + upper) / 2)}.`, calculator: basic(`(${lower}+${upper})÷2`) };
    }
    case 'c-25.0': {
      const slope = Number(text.match(/y=(\d*)x/)?.[1] || 1);
      const bounds = text.match(/(\d+)≤x≤(\d+)/);
      const [a, b] = bounds.slice(1).map(Number);
      return { ...guide, explanation: `y′=${slope}; độ dài L=(${b}−${a})√(1+${slope}²)=${b - a}√${1 + slope ** 2}.`, calculator: basic(`(${b}−${a})×√(1+${slope}²)`) };
    }
    default: return guide;
  }
}
