const root = 'https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/';
export const calculatorSources = {
  calculate: `${root}calculation_calculator/calculation_modes.html`,
  integral: `${root}function_calculations/integration_calculations/`,
  derivative: `${root}function_calculations/differential_calculations/`,
  distribution: `${root}using_calculation_modes/distribution_calculations/`,
  statistics: `${root}using_calculation_modes/statistical_calculations/using.html`,
  combination: `${root}function_calculations/permutation.html`,
  complex: `${root}using_calculation_modes/complex_number/`,
};

// Named menu items work with either menu layout. No unsupported symbolic CAS,
// limit, inverse-t or chi-square distribution commands are suggested.
export const calc = (text, source = 'calculate') => ({ text, source: calculatorSources[source] });
export const integral = calc('MENU → Calculate → phím ∫; nhập hàm, cận dưới và cận trên → =. Có lượng giác: đặt Radian.', 'integral');
export const derivative = calc('MENU → Calculate → SHIFT ∫ (d/dx); nhập hàm và điểm cần tính → =. Có lượng giác: đặt Radian; máy cho giá trị gần đúng.', 'derivative');
export const mean = calc('MENU → Statistics → 1-Variable; nhập dữ liệu → OPTN → 1-Variable Calc → đọc x̄. Có tần số: bật Statistics → On trong SETUP rồi nhập Freq.', 'statistics');
export const variance = calc('MENU → Statistics → 1-Variable; nhập mẫu → OPTN → 1-Variable Calc. Đọc σx² cho mẫu số n, sx² cho mẫu số n−1.', 'statistics');
export const binomial = calc('MENU → Distribution → Binomial PD → Variable; nhập x=k, N=n và p theo đề → =.', 'distribution');
export const binomialCD = calc('MENU → Distribution → Binomial CD → Variable; nhập x=k, N=n, p → = để tính P(X≤k).', 'distribution');
export const poisson = calc('MENU → Distribution → Poisson PD → Variable; nhập x=k và λ theo đề → =.', 'distribution');
export const normal = calc('MENU → Distribution → Normal CD; nhập Lower, Upper, σ và μ theo đề → =. Dùng ±1×10⁹⁹ cho cận vô cực.', 'distribution');
export const combination = calc('MENU → Calculate; nhập n → SHIFT ÷ (nCr) → k → =.', 'combination');
