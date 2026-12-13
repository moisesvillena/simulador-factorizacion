/**
 * ============================================================================
 * BACKEND SEGURO — FACTORIZACIÓN Y PRODUCTOS NOTABLES (GOOGLE APPS SCRIPT)
 * ============================================================================
 * 1. Genera 10 ejercicios de Factorización 100% aleatorios EN EL SERVIDOR.
 * 2. Cero respuestas en el navegador (inmune a F12).
 * 3. Guarda las notas en Google Sheets ("Resultados - Simulador de Factorización"),
 *    compila un PDF oficial en LaTeX (pdflatex) y lo envía adjunto a mvillenam@udr.edu.ec.
 */

const CONFIG = {
  DOCENTE_EMAIL: 'mvillenam@udr.edu.ec',
  EXAM_QUESTION_COUNT: 10,
  EXAM_DURATION_MINUTES: 25,
  PASSING_SCORE_PERCENT: 60,
  SPREADSHEET_NAME: 'Resultados - Simulador de Factorización',
  SPREADSHEET_ID: ''
};

// ---------------- Motor Paramétrico de Factorización ----------------
const __engineScope = {};
(function (root) {


  // ---------------- Utilidades aleatorias ----------------
  function secureRandomFloat() {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function randInt(min, max) {
    return Math.floor(secureRandomFloat() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[randInt(0, arr.length - 1)];
  }

  function pickDistinct(arr, count) {
    const copy = arr.slice();
    const out = [];
    while (out.length < count && copy.length > 0) {
      const idx = randInt(0, copy.length - 1);
      out.push(copy.splice(idx, 1)[0]);
    }
    return out;
  }

  function secureShuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(0, i);
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function generarSessionId() {
    return '#' + String(randInt(100000, 999999));
  }

  // ---------------- Utilidades algebraicas y racionales ----------------
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  function makeRat(n, d) {
    if (d === 0) throw new Error('Denominador cero');
    if (n === 0) return { n: 0, d: 1 };
    const sign = (n < 0) !== (d < 0) ? -1 : 1;
    const g = gcd(n, d);
    return { n: sign * (Math.abs(n) / g), d: Math.abs(d) / g };
  }

  function ratToLatex(r) {
    const x = makeRat(r.n, r.d);
    if (x.d === 1) return String(x.n);
    if (x.n < 0) return `-\\dfrac{${Math.abs(x.n)}}{${x.d}}`;
    return `\\dfrac{${x.n}}{${x.d}}`;
  }

  // Formatea un término algebraico con signo correcto: coef * lit
  function fmtTerm(coef, lit, isFirst) {
    if (coef === 0) return '';
    const abs = Math.abs(coef);
    const body = lit ? (abs === 1 ? lit : `${abs}${lit}`) : String(abs);
    if (isFirst) return coef < 0 ? `-${body}` : body;
    return coef < 0 ? ` - ${body}` : ` + ${body}`;
  }

  // Formatea un polinomio a partir de pares [coef, lit]
  function fmtPoly(terms) {
    let out = '';
    for (let i = 0; i < terms.length; i++) {
      const [c, lit] = terms[i];
      if (c === 0) continue;
      out += fmtTerm(c, lit, out === '');
    }
    return out || '0';
  }

  // Formatea factor lineal (p*v + q)
  function fmtLinFactor(p, v, q) {
    const part1 = p === 1 ? v : (p === -1 ? `-${v}` : `${p}${v}`);
    if (q === 0) return part1;
    return q > 0 ? `(${part1} + ${q})` : `(${part1} - ${Math.abs(q)})`;
  }

  function ensureDistinctOptions(correct, candidates, backups) {
    const seen = new Set([correct]);
    const opts = [correct];
    const all = candidates.concat(backups || []);
    for (let i = 0; i < all.length && opts.length < 4; i++) {
      const c = all[i];
      if (c && !seen.has(c)) {
        seen.add(c);
        opts.push(c);
      }
    }
    return opts;
  }

  // ---------------- 18 Plantillas Paramétricas ----------------
  const TEMPLATES = [
    // 1. Producto suma por diferencia simple (Img 1 - 1a)
    {
      id: 'prod_suma_dif_simple',
      cat: 'Productos Notables',
      tag: 'tag-productos',
      generate() {
        const v = pick(['a', 'x', 'm', 'y', 'n']);
        const A = randInt(2, 7);
        const B = randInt(2, 9);
        const A2 = A * A;
        const B2 = B * B;
        const mid = 2 * A * B;
        const flipOrder = pick([true, false]);
        const expr = flipOrder
          ? `(${A}${v} - ${B})(${A}${v} + ${B})`
          : `(${A}${v} + ${B})(${A}${v} - ${B})`;

        const correct = `$${A2}${v}^2 - ${B2}$`;
        const opts = ensureDistinctOptions(
          correct,
          [
            `$${A2}${v}^2 + ${B2}$`,
            `$${A2}${v}^2 - ${mid}${v} + ${B2}$`,
            `$${A}${v}^2 - ${B2}$`
          ],
          [`$${A2}${v}^2 - ${2 * B}$`, `$${2 * A}${v}^2 - ${B2}$`]
        );

        return {
          q: `Desarrolla el producto notable $${expr}$:`,
          opts,
          exp: `Aplicamos suma por su diferencia $(u - w)(u + w) = u^2 - w^2$: $(${A}${v})^2 - ${B}^2 = \\boxed{${A2}${v}^2 - ${B2}}$.`
        };
      }
    },

    // 2. Suma por diferencia con monomios multivariables (Img 1 - 1b)
    {
      id: 'prod_suma_dif_multi',
      cat: 'Productos Notables',
      tag: 'tag-productos',
      generate() {
        const pair = pick([
          { l1: 'mn', l1sq: 'm^2n^2', l2: 'pq', l2sq: 'p^2q^2' },
          { l1: 'ab', l1sq: 'a^2b^2', l2: 'xy', l2sq: 'x^2y^2' },
          { l1: 'xy', l1sq: 'x^2y^2', l2: 'wz', l2sq: 'w^2z^2' },
          { l1: 'ac', l1sq: 'a^2c^2', l2: 'bd', l2sq: 'b^2d^2' }
        ]);
        const [A, B] = pickDistinct([2, 3, 4, 5, 6, 7, 8, 9], 2);
        const A2 = A * A;
        const B2 = B * B;

        const correct = `$${A2}${pair.l1sq} - ${B2}${pair.l2sq}$`;
        const opts = ensureDistinctOptions(
          correct,
          [
            `$${A2}${pair.l1sq} + ${B2}${pair.l2sq}$`,
            `$${A2}${pair.l1} - ${B2}${pair.l2}$`,
            `$${2 * A}${pair.l1sq} - ${2 * B}${pair.l2sq}$`
          ],
          [`$${A2}${pair.l1sq} - ${2 * A * B}${pair.l1}${pair.l2} + ${B2}${pair.l2sq}$`, `$${A}${pair.l1sq} - ${B}${pair.l2sq}$`]
        );

        return {
          q: `Desarrolla el producto $(${A}${pair.l1} + ${B}${pair.l2})(${A}${pair.l1} - ${B}${pair.l2})$:`,
          opts,
          exp: `Es una suma por diferencia $(u + w)(u - w) = u^2 - w^2$. Elevamos tanto coeficientes como cada variable al cuadrado: $(${A}${pair.l1})^2 - (${B}${pair.l2})^2 = \\boxed{${A2}${pair.l1sq} - ${B2}${pair.l2sq}}$.`
        };
      }
    },

    // 3. Suma por diferencia con potencias (Img 1 - 1c)
    {
      id: 'prod_suma_dif_pot',
      cat: 'Productos Notables',
      tag: 'tag-productos',
      generate() {
        const [A, B] = pickDistinct([2, 3, 4, 5, 6, 7, 8, 9], 2);
        const e1 = pick([2, 3]);
        const e2 = pick([2, 3]);
        const A2 = A * A;
        const B2 = B * B;

        const correct = `$${A2}x^{${2 * e1}} - ${B2}y^{${2 * e2}}$`;
        const opts = ensureDistinctOptions(
          correct,
          [
            `$${A2}x^{${2 * e1}} + ${B2}y^{${2 * e2}}$`,
            `$${A2}x^{${e1}} - ${B2}y^{${e2}}$`,
            `$${A2}x^{${2 * e1}} - ${2 * A * B}x^{${e1}}y^{${e2}} + ${B2}y^{${2 * e2}}$`
          ],
          [`$${2 * A}x^{${2 * e1}} - ${2 * B}y^{${2 * e2}}$`, `$${A2}x^{${e1 + 2}} - ${B2}y^{${e2 + 2}}$`]
        );

        return {
          q: `Desarrolla el producto $(${A}x^{${e1}} - ${B}y^{${e2}})(${A}x^{${e1}} + ${B}y^{${e2}})$:`,
          opts,
          exp: `Por suma por diferencia: $(${A}x^{${e1}})^2 - (${B}y^{${e2}})^2$. Multiplicando los exponentes por $2$ obtenemos $\\boxed{${A2}x^{${2 * e1}} - ${B2}y^{${2 * e2}}}$.`
        };
      }
    },

    // 4. Cuadrado de un binomio con fracciones (Img 1 - 1d)
    {
      id: 'prod_binomio_frac',
      cat: 'Productos Notables',
      tag: 'tag-productos',
      generate() {
        const f1 = pick([
          { p: 2, q: 5 }, { p: 3, q: 4 }, { p: 1, q: 3 },
          { p: 2, q: 3 }, { p: 3, q: 5 }, { p: 1, q: 4 }
        ]);
        const f2 = pick([
          { r: 3, s: 4 }, { r: 2, s: 5 }, { r: 1, s: 2 },
          { r: 4, s: 5 }, { r: 3, s: 2 }, { r: 2, s: 3 }
        ].filter((x) => !(x.r === f1.p && x.s === f1.q)));

        const isPlus = pick([true, true, false]);
        const op = isPlus ? '+' : '-';
        const sq1 = makeRat(f1.p * f1.p, f1.q * f1.q);
        const sq2 = makeRat(f2.r * f2.r, f2.s * f2.s);
        const mid = makeRat(2 * f1.p * f2.r, f1.q * f2.s);
        const midNoTwo = makeRat(f1.p * f2.r, f1.q * f2.s);

        const factor = `\\left(\\dfrac{${f1.p}}{${f1.q}}m ${op} \\dfrac{${f2.r}}{${f2.s}}n\\right)`;
        const correct = `$${ratToLatex(sq1)}m^2 ${op} ${ratToLatex(mid)}mn + ${ratToLatex(sq2)}n^2$`;
        const wrongNoMid = `$${ratToLatex(sq1)}m^2 ${op} ${ratToLatex(sq2)}n^2$`;
        const wrongForgotTwo = `$${ratToLatex(sq1)}m^2 ${op} ${ratToLatex(midNoTwo)}mn + ${ratToLatex(sq2)}n^2$`;
        const wrongLastMinus = `$${ratToLatex(sq1)}m^2 ${op} ${ratToLatex(mid)}mn - ${ratToLatex(sq2)}n^2$`;
        const wrongMidSign = `$${ratToLatex(sq1)}m^2 ${isPlus ? '-' : '+'} ${ratToLatex(mid)}mn + ${ratToLatex(sq2)}n^2$`;

        const opts = ensureDistinctOptions(
          correct,
          [wrongNoMid, wrongForgotTwo, wrongLastMinus],
          [wrongMidSign]
        );

        return {
          q: `Desarrolla el producto $${factor}${factor}$:`,
          opts,
          exp: `Como ambos factores son iguales, equivale al cuadrado de un binomio $(A ${op} B)^2 = A^2 ${op} 2AB + B^2$. Calculamos: $A^2 = ${ratToLatex(sq1)}m^2$, $2AB = 2\\left(\\dfrac{${f1.p}}{${f1.q}}\\right)\\left(\\dfrac{${f2.r}}{${f2.s}}\\right)mn = ${ratToLatex(mid)}mn$ y $B^2 = ${ratToLatex(sq2)}n^2$. Resultado: $\\boxed{${ratToLatex(sq1)}m^2 ${op} ${ratToLatex(mid)}mn + ${ratToLatex(sq2)}n^2}$.`
        };
      }
    },

    // 5. Factor común + trinomio cuadrático (Img 1 - Factoriza 1a)
    {
      id: 'fact_comun_trinomio',
      cat: 'Factor Común y Agrupación',
      tag: 'tag-comun',
      generate() {
        const v = pick(['x', 'a', 'm', 'y']);
        // Elegimos dos raíces enteras distintas no nulas con suma != 0 para que sea trinomio completo
        let r1, r2;
        for (let t = 0; t < 40; t++) {
          r1 = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
          r2 = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
          if (r1 !== r2 && r1 + r2 !== 0) break;
        }
        if (r1 === r2 || r1 + r2 === 0) { r1 = -2; r2 = 1; }
        // Orden canónico (mayor valor absoluto o menor primero)
        const b = r1 + r2;
        const c = r1 * r2;
        const poly = fmtPoly([[1, `${v}^3`], [b, `${v}^2`], [c, v]]);

        const f1 = fmtLinFactor(1, v, r1);
        const f2 = fmtLinFactor(1, v, r2);
        const correct = `$${v}${f1}${f2}$`;

        const d1 = `$${v}${fmtLinFactor(1, v, -r1)}${fmtLinFactor(1, v, -r2)}$`;
        const d2 = `$${v}${fmtLinFactor(1, v, r1)}${fmtLinFactor(1, v, -r2)}$`;
        const d3 = `$${f1}${f2}$`; // Olvidó el factor común v
        const d4 = `$${v}${fmtLinFactor(1, v, -r1)}${fmtLinFactor(1, v, r2)}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4, `$${v}^2${f1}$`]);

        return {
          q: `Factoriza completamente la expresión $${poly}$:`,
          opts,
          exp: `Primero extraemos el factor común $${v}$: $${v}(${fmtPoly([[1, `${v}^2`], [b, v], [c, '']])})$. Luego buscamos dos números cuya suma sea $${b}$ y producto sea $${c}$: son $${r1}$ y $${r2}$. Factorización completa: $\\boxed{${v}${f1}${f2}}$.`
        };
      }
    },

    // 6. Factor común numérico + diferencia de cuadrados (Img 1 - Factoriza 1c)
    {
      id: 'fact_comun_dif_cuad',
      cat: 'Factor Común y Agrupación',
      tag: 'tag-comun',
      generate() {
        const k = pick([2, 3, 4, 5, 6]);
        const b = pick([2, 3, 4, 5, 6, 7]);
        const coefY = k * b * b;

        const correct = `$${k}(x - ${b}y)(x + ${b}y)$`;
        const d1 = `$${k}(x - ${b}y)^2$`;
        const d2 = `$${k}(x - ${b * b}y)(x + ${b * b}y)$`;
        const d3 = `$(${k}x - ${b}y)(x + ${b}y)$`;
        const d4 = `$${k}(x + ${b}y)^2$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Factoriza completamente $${k}x^2 - ${coefY}y^2$:`,
          opts,
          exp: `Extraemos primero el factor común numérico $${k}$: $${k}(x^2 - ${b * b}y^2)$. Dentro del paréntesis hay una diferencia de cuadrados ($\\sqrt{${b * b}y^2} = ${b}y$), por lo que resulta $\\boxed{${k}(x - ${b}y)(x + ${b}y)}$.`
        };
      }
    },

    // 7. Factorización por agrupación de términos
    {
      id: 'fact_agrupacion',
      cat: 'Factor Común y Agrupación',
      tag: 'tag-comun',
      generate() {
        const A = pick([2, 3, 4, 5]);
        const B = pick([2, 3, 4, 5, 7].filter((v) => gcd(v, A) === 1));
        const C = pick([1, 2, 3]);
        const s1 = pick([1, -1]); // signo de B en (Ax + s1*B)
        const s2 = pick([1, -1]); // signo de C en (y + s2*C)

        // (A*x + s1*B)(y + s2*C) = A*x*y + A*s2*C*x + s1*B*y + s1*s2*B*C
        const poly = fmtPoly([
          [A, 'xy'],
          [A * s2 * C, 'x'],
          [s1 * B, 'y'],
          [s1 * s2 * B * C, '']
        ]);

        const fX = fmtLinFactor(A, 'x', s1 * B);
        const fY = fmtLinFactor(1, 'y', s2 * C);
        const correct = `$${fX}${fY}$`;

        const d1 = `$${fmtLinFactor(A, 'x', -s1 * B)}${fY}$`;
        const d2 = `$${fX}${fmtLinFactor(1, 'y', -s2 * C)}$`;
        const d3 = `$${fmtLinFactor(A, 'x', -s1 * B)}${fmtLinFactor(1, 'y', -s2 * C)}$`;
        const d4 = `$${fmtLinFactor(B, 'x', s1 * A)}${fY}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Factoriza por agrupación de términos: $${poly}$`,
          opts,
          exp: `Agrupamos los dos primeros y los dos últimos términos: $${A}x${fY} ${s1 > 0 ? '+' : '-'} ${B}${fY}$. Extrayendo el factor común binomio $${fY}$ obtenemos $\\boxed{${fX}${fY}}$.`
        };
      }
    },

    // 8. Diferencia de cuadrados con unidad / potencias pares (Img 1 - Factoriza 1e)
    {
      id: 'fact_dif_cuad_unidad',
      cat: 'Diferencia de Cuadrados y TCP',
      tag: 'tag-cuadrados',
      generate() {
        const c = pick([1, 1, 2, 3, 4, 5]);
        const c2 = c * c;
        const p1 = pick([1, 2]);
        const p2 = pick([2, 3]);
        const pair = pick([['m', 'n'], ['x', 'y'], ['a', 'b']]);
        const v1 = pair[0], v2 = pair[1];
        const halfLit = `${p1 === 1 ? v1 : `${v1}^{${p1}}`}${v2}^{${p2}}`;
        const fullLit = `${v1}^{${2 * p1}}${v2}^{${2 * p2}}`;

        const correct = `$(${c} - ${halfLit})(${c} + ${halfLit})$`;
        const d1 = `$(${c} - ${halfLit})^2$`;
        const d2 = `$(${c2} - ${halfLit})(${c2} + ${halfLit})$`;
        const d3 = `$(${c} - ${v1}^{${p1}}${v2}^{${p2 * 2}})(${c} + ${v1}^{${p1}}${v2}^{${p2 * 2}})$`;
        const d4 = `$(${c} + ${halfLit})^2$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Factoriza completamente $${c2} - ${fullLit}$:`,
          opts,
          exp: `Reconocemos una diferencia de cuadrados $u^2 - w^2 = (u - w)(u + w)$ con $u = \\sqrt{${c2}} = ${c}$ y $w = \\sqrt{${fullLit}} = ${halfLit}$. Por tanto: $\\boxed{(${c} - ${halfLit})(${c} + ${halfLit})}$.`
        };
      }
    },

    // 9. Trinomio Cuadrado Perfecto (TCP)
    {
      id: 'fact_tcp',
      cat: 'Diferencia de Cuadrados y TCP',
      tag: 'tag-cuadrados',
      generate() {
        const A = pick([2, 3, 4, 5, 6]);
        const B = pick([1, 2, 3, 4, 5, 7].filter((v) => gcd(v, A) === 1));
        const isPlus = pick([true, false]);
        const op = isPlus ? '+' : '-';
        const opp = isPlus ? '-' : '+';

        const poly = fmtPoly([
          [A * A, 'x^2'],
          [(isPlus ? 1 : -1) * 2 * A * B, 'xy'],
          [B * B, 'y^2']
        ]);

        const termB = B === 1 ? 'y' : `${B}y`;
        const correct = `$(${A}x ${op} ${termB})^2$`;
        const d1 = `$(${A}x ${opp} ${termB})^2$`;
        const d2 = `$(${A}x - ${termB})(${A}x + ${termB})$`;
        const d3 = `$(${A * A}x ${op} ${B * B}y)^2$`;
        const d4 = `$(${A}x ${op} ${2 * B}y)^2$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Factoriza el trinomio cuadrado perfecto $${poly}$:`,
          opts,
          exp: `Las raíces de los extremos son $\\sqrt{${A * A}x^2} = ${A}x$ y $\\sqrt{${B * B}y^2} = ${termB}$. Verificamos el doble producto: $2(${A}x)(${termB}) = ${2 * A * B}xy$, que coincide con el término central (signo "$${op}$"). Así resulta $\\boxed{(${A}x ${op} ${termB})^2}$.`
        };
      }
    },

    // 10. Trinomio de la forma x^2 + bx + c (Img 1 - Factoriza 1d)
    {
      id: 'fact_trinomio_simple',
      cat: 'Trinomios Cuadráticos',
      tag: 'tag-trinomios',
      generate() {
        const v = pick(['m', 'x', 'a', 'y', 'n']);
        const mode = pick(['pos_pos', 'neg_neg', 'mixed']);
        let r1, r2;
        if (mode === 'pos_pos') {
          [r1, r2] = pickDistinct([2, 3, 4, 5, 6, 7, 8, 9, 12, 16], 2);
          if (r1 < r2) { const t = r1; r1 = r2; r2 = t; }
        } else if (mode === 'neg_neg') {
          const [a, b] = pickDistinct([2, 3, 4, 5, 6, 7, 8, 9], 2);
          r1 = -Math.max(a, b);
          r2 = -Math.min(a, b);
        } else {
          const a = randInt(3, 10);
          const b = pick([1, 2, 3, 4, 5, 6, 7, 8].filter((k) => k !== a));
          const flip = pick([true, false]);
          r1 = flip ? a : -a;
          r2 = flip ? -b : b;
        }

        const bCoef = r1 + r2;
        const cCoef = r1 * r2;
        const poly = fmtPoly([[1, `${v}^2`], [bCoef, v], [cCoef, '']]);

        const f1 = fmtLinFactor(1, v, r1);
        const f2 = fmtLinFactor(1, v, r2);
        const correct = `$${f1}${f2}$`;

        const d1 = `$${fmtLinFactor(1, v, -r1)}${fmtLinFactor(1, v, -r2)}$`;
        const d2 = `$${fmtLinFactor(1, v, r1)}${fmtLinFactor(1, v, -r2)}$`;
        const d3 = `$${fmtLinFactor(1, v, -r1)}${fmtLinFactor(1, v, r2)}$`;
        const d4 = `$${fmtLinFactor(1, v, r1 + 1)}${fmtLinFactor(1, v, r2 - 1)}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Factoriza el trinomio $${poly}$:`,
          opts,
          exp: `Buscamos dos números que sumados den $${bCoef}$ y multiplicados den $${cCoef}$. Estos números son $${r1}$ y $${r2}$ ($${r1} + (${r2}) = ${bCoef}$ y $(${r1})(${r2}) = ${cCoef}$). Por tanto: $\\boxed{${f1}${f2}}$.`
        };
      }
    },

    // 11. Trinomio de la forma ax^2 + bx + c con a != 1 (Img 1 - Factoriza 1f)
    {
      id: 'fact_trinomio_general',
      cat: 'Trinomios Cuadráticos',
      tag: 'tag-trinomios',
      generate() {
        const v = pick(['a', 'x', 'm', 'y']);
        // (p*v + q)(r*v + s) con p > 1, gcd(p,q)=1, gcd(r,s)=1 y b != 0
        let p, q, r, s, aCoef, bCoef, cCoef;
        for (let tries = 0; tries < 60; tries++) {
          p = pick([2, 3, 4, 5]);
          r = pick([1, 1, 2, 3]);
          q = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
          s = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
          if (gcd(p, q) !== 1 || gcd(r, s) !== 1) continue;
          if (p === r && q === s) continue;
          aCoef = p * r;
          bCoef = p * s + q * r;
          cCoef = q * s;
          if (bCoef !== 0 && aCoef >= 2 && aCoef <= 12) break;
        }
        if (!bCoef || gcd(p, q) !== 1 || gcd(r, s) !== 1) {
          p = 2; q = 3; r = 1; s = -4;
          aCoef = 2; bCoef = -5; cCoef = -12;
        }

        const poly = fmtPoly([[aCoef, `${v}^2`], [bCoef, v], [cCoef, '']]);
        const f1 = fmtLinFactor(p, v, q);
        const f2 = fmtLinFactor(r, v, s);
        const correct = `$${f1}${f2}$`;

        const d1 = `$${fmtLinFactor(p, v, -q)}${fmtLinFactor(r, v, -s)}$`;
        const d2 = `$${fmtLinFactor(p, v, s)}${fmtLinFactor(r, v, q)}$`;
        const d3 = `$${fmtLinFactor(p, v, -q)}${fmtLinFactor(r, v, s)}$`;
        const d4 = `$${fmtLinFactor(p, v, q)}${fmtLinFactor(r, v, -s)}$`;

        // Filtramos distractores que por casualidad dieran el mismo producto expandido (aCoef, bCoef, cCoef)
        function isSameQuadratic(P, Q, R, S) {
          return P * R === aCoef && (P * S + Q * R) === bCoef && Q * S === cCoef;
        }
        const candList = [
          { str: d1, same: isSameQuadratic(p, -q, r, -s) },
          { str: d2, same: isSameQuadratic(p, s, r, q) },
          { str: d3, same: isSameQuadratic(p, -q, r, s) },
          { str: d4, same: isSameQuadratic(p, q, r, -s) },
          { str: `$${fmtLinFactor(aCoef, v, q)}${fmtLinFactor(1, v, s)}$`, same: isSameQuadratic(aCoef, q, 1, s) }
        ].filter((x) => !x.same).map((x) => x.str);

        const opts = ensureDistinctOptions(correct, candList, [`$${fmtLinFactor(p, v, q + 1)}${fmtLinFactor(r, v, s)}$`]);

        return {
          q: `Factoriza completamente el trinomio $${poly}$:`,
          opts,
          exp: `Usamos el método de aspa simple (o $ac = ${aCoef} \\cdot (${cCoef}) = ${aCoef * cCoef}$): descomponemos $${bCoef}${v} = ${fmtPoly([[p * s, v], [q * r, v]])}$. Comprobando los productos cruzados: $(${p}${v})(${s}) + (${q})(${r === 1 ? v : r + v}) = ${bCoef}${v}$. Por lo tanto: $\\boxed{${f1}${f2}}$.`
        };
      }
    },

    // 12. Diferencia de cubos perfectos (Img 1 - Factoriza 1b)
    {
      id: 'fact_dif_cubos',
      cat: 'Suma y Diferencia de Cubos',
      tag: 'tag-cubos',
      generate() {
        const [a, b] = pickDistinct([2, 3, 4, 5], 2);
        const yExp = pick([1, 2, 2]); // y^3 o y^6 como en el PDF (125x^3 - 27y^6)
        const a3 = a * a * a;
        const b3 = b * b * b;
        const yTerm = yExp === 1 ? 'y' : `y^2`;
        const ySq = yExp === 1 ? 'y^2' : `y^4`;
        const yCub = yExp === 1 ? 'y^3' : `y^6`;

        const correct = `$(${a}x - ${b}${yTerm})(${a * a}x^2 + ${a * b}x${yTerm} + ${b * b}${ySq})$`;
        const d1 = `$(${a}x - ${b}${yTerm})(${a * a}x^2 - ${a * b}x${yTerm} + ${b * b}${ySq})$`; // Error de signo en el término medio
        const d2 = `$(${a}x - ${b}${yTerm})(${a * a}x^2 + ${2 * a * b}x${yTerm} + ${b * b}${ySq})$`; // Puso 2ab en vez de ab
        const d3 = `$(${a}x + ${b}${yTerm})(${a * a}x^2 - ${a * b}x${yTerm} + ${b * b}${ySq})$`; // Confundió con suma de cubos
        const d4 = `$(${a}x - ${b}${yTerm})^3$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Factoriza la diferencia de cubos $${a3}x^3 - ${b3}${yCub}$:`,
          opts,
          exp: `Usamos $u^3 - w^3 = (u - w)(u^2 + uw + w^2)$ con $u = \\sqrt[3]{${a3}x^3} = ${a}x$ y $w = \\sqrt[3]{${b3}${yCub}} = ${b}${yTerm}$. Sustituyendo: $\\boxed{(${a}x - ${b}${yTerm})(${a * a}x^2 + ${a * b}x${yTerm} + ${b * b}${ySq})}$.`
        };
      }
    },

    // 13. Suma de cubos perfectos (compañero de 1b)
    {
      id: 'fact_suma_cubos',
      cat: 'Suma y Diferencia de Cubos',
      tag: 'tag-cubos',
      generate() {
        const [a, b] = pickDistinct([1, 2, 3, 4, 5], 2);
        const yExp = pick([1, 2]);
        const a3 = a * a * a;
        const b3 = b * b * b;
        const uTerm = a === 1 ? 'x' : `${a}x`;
        const uSq = a === 1 ? 'x^2' : `${a * a}x^2`;
        const yTerm = yExp === 1 ? 'y' : 'y^2';
        const wTerm = b === 1 ? yTerm : `${b}${yTerm}`;
        const wSq = b === 1 ? (yExp === 1 ? 'y^2' : 'y^4') : `${b * b}${yExp === 1 ? 'y^2' : 'y^4'}`;
        const uw = (a * b === 1) ? `x${yTerm}` : `${a * b}x${yTerm}`;
        const twoUw = `${2 * a * b}x${yTerm}`;
        const expr = `${a3 === 1 ? '' : a3}x^3 + ${b3 === 1 ? '' : b3}${yExp === 1 ? 'y^3' : 'y^6'}`;

        const correct = `$(${uTerm} + ${wTerm})(${uSq} - ${uw} + ${wSq})$`;
        const d1 = `$(${uTerm} + ${wTerm})(${uSq} + ${uw} + ${wSq})$`;
        const d2 = `$(${uTerm} + ${wTerm})(${uSq} - ${twoUw} + ${wSq})$`;
        const d3 = `$(${uTerm} - ${wTerm})(${uSq} + ${uw} + ${wSq})$`;
        const d4 = `$(${uTerm} + ${wTerm})^3$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Factoriza la suma de cubos $${expr}$:`,
          opts,
          exp: `Aplicamos $u^3 + w^3 = (u + w)(u^2 - uw + w^2)$ con $u = ${uTerm}$ y $w = ${wTerm}$. Sustituyendo: $\\boxed{(${uTerm} + ${wTerm})(${uSq} - ${uw} + ${wSq})}$.`
        };
      }
    },

    // 14. Completar identidad: producto de binomios con término común (Img 2 - 2a)
    {
      id: 'comp_binomios_comun',
      cat: 'Completar Identidades',
      tag: 'tag-completar',
      generate() {
        const [p, q] = pickDistinct([2, 3, 4, 5, 6, 7, 8, 9], 2);
        const s1 = pick([1, -1]);
        const s2 = -s1; // Signos opuestos como (x + 5b)(x - 7b)
        const c1 = s1 * p;
        const c2 = s2 * q;
        const midCoef = c1 + c2; // != 0 porque p != q
        const prodCoef = c1 * c2; // negativo

        const f1 = c1 > 0 ? `(x + ${c1}b)` : `(x - ${Math.abs(c1)}b)`;
        const f2 = c2 > 0 ? `(x + ${c2}b)` : `(x - ${Math.abs(c2)}b)`;

        const ansLit = fmtTerm(midCoef, 'bx', true);
        const correct = `$${ansLit}$`;
        const d1 = `$${fmtTerm(-midCoef, 'bx', true)}$`;
        const d2 = `$${fmtTerm(p + q, 'bx', true)}$`;
        const d3 = `$${fmtTerm(-(p + q), 'bx', true)}$`;
        const d4 = `$${fmtTerm(midCoef, 'b^2x', true)}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `¿Qué término debe ir en el recuadro $\\square$ para que la igualdad sea verdadera?<br>$${f1}${f2} = x^2 - ${Math.abs(prodCoef)}b^2 + \\square$`,
          opts,
          exp: `Desarrollamos el producto: $${f1}${f2} = x^2 ${fmtTerm(midCoef, 'bx', false)} - ${Math.abs(prodCoef)}b^2$. Comparando con $x^2 - ${Math.abs(prodCoef)}b^2 + \\square$, el término faltante es $\\boxed{${ansLit}}$.`
        };
      }
    },

    // 15. Completar identidad: cuadrado de binomio con dos recuadros (Img 2 - 2b)
    {
      id: 'comp_cuadrado_doble',
      cat: 'Completar Identidades',
      tag: 'tag-completar',
      generate() {
        const a = pick([2, 3, 4, 5]);
        const c = pick([1, 1, 2, 3]); // coeficiente de y^2
        const midCoef = 2 * a * c;
        const box1 = c === 1 ? 'y^2' : `${c}y^2`;
        const box2 = c === 1 ? 'y^4' : `${c * c}y^4`;

        const correct = `$\\square_1 = ${box1}$ y $\\square_2 = ${box2}$`;
        const d1 = `$\\square_1 = ${2 * c}y^2$ y $\\square_2 = ${4 * c * c}y^4$`;
        const d2 = `$\\square_1 = ${box1}$ y $\\square_2 = ${c === 1 ? 'y^2' : `${c * c}y^2`}$`;
        const d3 = `$\\square_1 = ${c === 1 ? '2y^2' : `${c}y`}$ y $\\square_2 = ${c === 1 ? '4y^4' : `${c * c}y^2`}$`;
        const d4 = `$\\square_1 = ${box1}$ y $\\square_2 = ${2 * c * c}y^4$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Completa los dos recuadros para que la proposición sea verdadera:<br>$(${a}x + \\square_1)^2 = ${a * a}x^2 + ${midCoef}xy^2 + \\square_2$`,
          opts,
          exp: `En $(${a}x + \\square_1)^2$, el doble producto es $2(${a}x)(\\square_1) = ${2 * a}x \\cdot \\square_1$. Igualando a $${midCoef}xy^2$ despejamos $\\square_1 = \\dfrac{${midCoef}xy^2}{${2 * a}x} = ${box1}$. Luego el último término es $(\\square_1)^2 = (${box1})^2 = ${box2}$. Solución: $\\boxed{\\square_1 = ${box1},\\; \\square_2 = ${box2}}$.`
        };
      }
    },

    // 16. Completar identidad: suma por diferencia con fracción algebraica (Img 2 - 2c)
    {
      id: 'comp_dif_cuad_frac',
      cat: 'Completar Identidades',
      tag: 'tag-completar',
      generate() {
        const c = randInt(2, 9);
        const v = pick(['m', 'a', 'k', 'y']);
        const expX = pick([2, 3]);
        const c2 = c * c;

        const correct = `$\\dfrac{${c2}}{${v}^2}$`;
        const d1 = `$\\dfrac{${c2}}{${v}}$`;
        const d2 = `$\\dfrac{${2 * c}}{${v}^2}$`;
        const d3 = `$-\\dfrac{${c2}}{${v}^2}$`;
        const d4 = `$\\dfrac{${c}}{${v}^2}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `¿Qué expresión debe ir en $\\square$ para que la igualdad sea verdadera?<br>$\\left(x^{${expX}} - \\dfrac{${c}}{${v}}\\right)\\left(x^{${expX}} + \\dfrac{${c}}{${v}}\\right) = x^{${2 * expX}} - \\square$`,
          opts,
          exp: `Por suma por diferencia: $(x^{${expX}})^2 - \\left(\\dfrac{${c}}{${v}}\\right)^2 = x^{${2 * expX}} - \\dfrac{${c2}}{${v}^2}$. Como el signo menos ya está escrito delante del recuadro, $\\square = \\boxed{\\dfrac{${c2}}{${v}^2}}$.`
        };
      }
    },

    // 17. Completar identidad: factor común cúbico + binomios con dos recuadros (Img 2 - 2d)
    {
      id: 'comp_cubico_doble',
      cat: 'Completar Identidades',
      tag: 'tag-completar',
      generate() {
        const v = pick(['k', 'x', 'm']);
        const p = pick([1, 2, 3]);
        const q = pick([2, 3, 4, 5, 6].filter((val) => val > p)); // q > p para que (q-p) > 0 como k^3 + 2ak^2
        const diff = q - p;
        const prod = p * q;

        const f1 = p === 1 ? `(${v} - a)` : `(${v} - ${p}a)`;
        const f2 = `(${v} + ${q}a)`;
        const midTerm = diff === 1 ? `a${v}^2` : `${diff}a${v}^2`;

        const correct = `$\\square_1 = ${v}$ y $\\square_2 = -${prod}a^2${v}$`;
        const d1 = `$\\square_1 = ${v}$ y $\\square_2 = ${prod}a^2${v}$`;
        const d2 = `$\\square_1 = ${v}$ y $\\square_2 = -${prod}a^2$`;
        const d3 = `$\\square_1 = ${v}^2$ y $\\square_2 = -${prod}a^2${v}$`;
        const d4 = `$\\square_1 = a$ y $\\square_2 = -${prod}a^2${v}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `Completa los recuadros para obtener una proposición verdadera:<br>$\\square_1\\,${f1}${f2} = ${v}^3 + ${midTerm} + \\square_2$`,
          opts,
          exp: `Primero multiplicamos $${f1}${f2} = ${v}^2 + ${midTerm.replace(`${v}^2`, v)} - ${prod}a^2$. Para llegar a $${v}^3 + ${midTerm} + \\square_2$, debemos multiplicar todo por $\\square_1 = ${v}$, lo que genera el último término $\\square_2 = ${v}(-${prod}a^2) = -${prod}a^2${v}$. Respuesta: $\\boxed{\\square_1 = ${v},\\; \\square_2 = -${prod}a^2${v}}$.`
        };
      }
    },

    // 18. Completar identidad: suma por diferencia elevada al cuadrado (Img 2 - 2e)
    {
      id: 'comp_producto_al_cuad',
      cat: 'Completar Identidades',
      tag: 'tag-completar',
      generate() {
        const b = pick([2, 3, 4, 5]);
        const expA = pick([3, 3, 2]); // x^3 como en Img 2 - 2e, o x^2
        const b2 = b * b;
        const b4 = b2 * b2;
        const midRat = makeRat(2, b2); // 2 / b^2 reducido (para b=2 -> 1/2!)
        const wrongNoTwo = makeRat(1, b2);
        const wrongB4 = makeRat(2, b4);

        const expMid = 2 * expA + 2; // x^{2*expA} * x^2
        const expLead = 4 * expA;

        function fmtFracVar(rat, power) {
          const numStr = rat.n === 1 ? `x^{${power}}` : `${rat.n}x^{${power}}`;
          return rat.d === 1 ? numStr : `\\dfrac{${numStr}}{${rat.d}}`;
        }

        const correct = `$${fmtFracVar(midRat, expMid)}$`;
        const d1 = `$${fmtFracVar(wrongNoTwo, expMid)}$`;
        const d2 = `$${fmtFracVar(midRat, expA + 1)}$`;
        const d3 = `$${fmtFracVar(wrongB4, expMid)}$`;
        const d4 = `$${fmtFracVar(makeRat(4, b2), expMid)}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4]);

        return {
          q: `¿Qué término debe ir en $\\square$ para que la igualdad sea verdadera?<br>$\\left[\\left(x^{${expA}} - \\dfrac{x}{${b}}\\right)\\left(x^{${expA}} + \\dfrac{x}{${b}}\\right)\\right]^2 = x^{${expLead}} + \\dfrac{x^4}{${b4}} - \\square$`,
          opts,
          exp: `Primero aplicamos suma por diferencia dentro del corchete: $\\left(x^{${2 * expA}} - \\dfrac{x^2}{${b2}}\\right)^2$. Ahora elevamos al cuadrado: $(x^{${2 * expA}})^2 - 2(x^{${2 * expA}})\\left(\\dfrac{x^2}{${b2}}\\right) + \\left(\\dfrac{x^2}{${b2}}\\right)^2 = x^{${expLead}} - ${fmtFracVar(midRat, expMid)} + \\dfrac{x^4}{${b4}}$. Por lo tanto $\\square = \\boxed{${fmtFracVar(midRat, expMid)}}$.`
        };
      }
    }
  ];

  function generarConjunto(cantidad) {
    const n = Math.min(Math.max(1, cantidad || 10), TEMPLATES.length);
    const byCat = {};
    TEMPLATES.forEach((tpl) => {
      if (!byCat[tpl.cat]) byCat[tpl.cat] = [];
      byCat[tpl.cat].push(tpl);
    });

    const cats = secureShuffle(Object.keys(byCat));
    const chosen = [];
    const usedIds = new Set();

    // 1 de cada categoría primero (6 categorías)
    for (let i = 0; i < cats.length && chosen.length < n; i++) {
      const tpl = pick(byCat[cats[i]]);
      chosen.push(tpl);
      usedIds.add(tpl.id);
    }

    // Completar el resto aleatoriamente sin repetir plantilla
    const remaining = secureShuffle(TEMPLATES.filter((t) => !usedIds.has(t.id)));
    for (let i = 0; i < remaining.length && chosen.length < n; i++) {
      chosen.push(remaining[i]);
    }

    return secureShuffle(chosen).map((tpl) => {
      const raw = tpl.generate();
      const tagged = raw.opts.map((text, idx) => ({ text, correct: idx === 0 }));
      const shuffled = secureShuffle(tagged);
      return {
        templateId: tpl.id,
        cat: tpl.cat,
        tag: tpl.tag,
        q: raw.q,
        opts: shuffled.map((o) => o.text),
        ans: shuffled.findIndex((o) => o.correct),
        exp: raw.exp
      };
    });
  }

  root.FactoringEngine = {
    TEMPLATES: TEMPLATES,
    generarConjunto: generarConjunto,
    generarSessionId: generarSessionId,
    secureShuffle: secureShuffle
  };

})(__engineScope);

const ServerEngine = __engineScope.FactoringEngine;

// ---------------- Endpoints Web App ----------------
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonResponse({
    status: 'ok',
    service: 'Simulador de Factorización - Servidor Seguro',
    docenteEmail: CONFIG.DOCENTE_EMAIL
  });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    if (body.action === 'start_exam') return jsonResponse(handleStartExam(body));
    if (body.action === 'submit_exam') return jsonResponse(handleSubmitExam(body));
    return jsonResponse({ error: 'Acción no reconocida.' });
  } catch (err) {
    return jsonResponse({ error: err && err.message ? err.message : String(err) });
  }
}

function handleStartExam(body) {
  const nombre = String(body.nombre || '').trim().slice(0, 60);
  const apellido = String(body.apellido || '').trim().slice(0, 60);
  const email = String(body.email || '').trim().slice(0, 100);
  const paralelo = String(body.paralelo || '').trim().slice(0, 40);

  if (nombre.length < 2 || apellido.length < 2) {
    throw new Error('Nombre y apellido son obligatorios.');
  }

  const generated = ServerEngine.generarConjunto(CONFIG.EXAM_QUESTION_COUNT);
  const sesion = ServerEngine.generarSessionId();
  const examToken = Utilities.getUuid().replace(/-/g, '') + '-' + Date.now();
  const durationSeconds = CONFIG.EXAM_DURATION_MINUTES * 60;
  const startedAt = Date.now();
  const expiresAt = startedAt + durationSeconds * 1000;

  const sessionRecord = {
    examToken: examToken,
    sesion: sesion,
    nombre: nombre,
    apellido: apellido,
    email: email,
    paralelo: paralelo,
    startedAt: startedAt,
    expiresAt: expiresAt,
    items: generated
  };

  CacheService.getScriptCache().put('fact_exam_' + examToken, JSON.stringify(sessionRecord), 7200);

  const publicQuestions = generated.map(function (item) {
    return { cat: item.cat, tag: item.tag, q: item.q, opts: item.opts };
  });

  return {
    examToken: examToken,
    sesion: sesion,
    durationSeconds: durationSeconds,
    expiresAt: expiresAt,
    questions: publicQuestions
  };
}

function handleSubmitExam(body) {
  const examToken = String(body.examToken || '').trim();
  const answers = Array.isArray(body.answers) ? body.answers : [];
  const tabSwitches = Math.max(0, Number(body.tabSwitches) || 0);
  const porTiempoAgotado = Boolean(body.porTiempoAgotado);

  if (!examToken) throw new Error('Token de examen inválido.');

  const cache = CacheService.getScriptCache();
  const rawSession = cache.get('fact_exam_' + examToken);
  if (!rawSession) {
    throw new Error('La sesión del examen expiró o ya fue enviada anteriormente.');
  }
  cache.remove('fact_exam_' + examToken);

  const session = JSON.parse(rawSession);
  const letters = ['A', 'B', 'C', 'D'];
  let correctas = 0;

  const review = session.items.map(function (ex, idx) {
    const sel = typeof answers[idx] === 'number' ? answers[idx] : -1;
    const ok = sel === ex.ans;
    if (ok) correctas++;
    return {
      numero: idx + 1,
      categoria: ex.cat,
      q: ex.q,
      opts: ex.opts,
      sel: sel,
      ans: ex.ans,
      exp: ex.exp,
      pregunta: latexATextoPlano(ex.q),
      respuestaEstudiante: (sel >= 0 && sel < ex.opts.length)
        ? (letters[sel] + ') ' + latexATextoPlano(ex.opts[sel]))
        : 'Sin responder',
      respuestaCorrecta: letters[ex.ans] + ') ' + latexATextoPlano(ex.opts[ex.ans]),
      correcta: ok
    };
  });

  const total = session.items.length;
  const nota = Math.round((correctas / total) * 100);
  const aprobado = nota >= CONFIG.PASSING_SCORE_PERCENT;
  const estado = aprobado ? 'APROBADO' : 'REPROBADO';

  const maxSec = CONFIG.EXAM_DURATION_MINUTES * 60;
  const elapsedSec = Math.min(maxSec, Math.max(1, Math.round((Date.now() - session.startedAt) / 1000)));
  const tiempoEmpleado = Math.floor(elapsedSec / 60) + ' min ' + String(elapsedSec % 60).padStart(2, '0') + ' s';
  const fecha = Utilities.formatDate(new Date(), 'America/Guayaquil', 'dd/MM/yyyy HH:mm');
  const nombreCompleto = session.nombre + ' ' + session.apellido;

  const detalleTexto = review.map(function (d) {
    return d.numero + '. [' + (d.correcta ? 'OK' : 'X') + '] (' + d.categoria + ') ' + d.pregunta +
      '\n   Respondido: ' + d.respuestaEstudiante +
      '\n   Correcta:   ' + d.respuestaCorrecta;
  }).join('\n');

  const asunto = 'Informe Factorización - ' + nombreCompleto + ' (' + nota + '%)';
  const cuerpoPlano = [
    'INFORME DE EXAMEN FINAL - FACTORIZACIÓN Y PRODUCTOS NOTABLES',
    '============================================================',
    'Estudiante:           ' + nombreCompleto,
    session.paralelo ? ('Paralelo / Curso:     ' + session.paralelo) : null,
    session.email ? ('Correo estudiante:    ' + session.email) : null,
    'Calificación:         ' + nota + '% (' + correctas + ' de ' + total + ' correctas)',
    'Estado:               ' + estado,
    'Tiempo empleado:      ' + tiempoEmpleado + (porTiempoAgotado ? ' (tiempo agotado)' : ''),
    'Cambios de pestaña:   ' + tabSwitches,
    'ID de sesión:         ' + session.sesion,
    'Fecha y hora:         ' + fecha,
    '',
    'Se adjunta el informe oficial en PDF compilado con LaTeX.'
  ].filter(Boolean).join('\n');

  // 1. Guardar en Google Sheets
  try {
    saveResultToSheet({
      fecha: fecha,
      sesion: session.sesion,
      nombre: session.nombre,
      apellido: session.apellido,
      paralelo: session.paralelo,
      email: session.email,
      nota: nota,
      correctas: correctas + '/' + total,
      estado: estado,
      tiempoEmpleado: tiempoEmpleado,
      tabSwitches: tabSwitches,
      detalleTexto: detalleTexto
    });
  } catch (sheetErr) {
    Logger.log('Error guardando en Sheets: ' + sheetErr);
  }

  // 2. Generar PDF en LaTeX real (con respaldo automático) y enviar correo
  let emailSent = false;
  let emailError = '';
  let pdfMethod = 'none';
  try {
    const safeName = (session.nombre + '_' + session.apellido)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Estudiante';
    const safeSes = String(session.sesion || '').replace(/[^a-zA-Z0-9]/g, '');
    const pdfFilename = 'Informe_Factorizacion_' + safeName + '_' + safeSes + '.pdf';

    const reportModel = {
      nombreCompleto: nombreCompleto,
      paralelo: session.paralelo,
      emailEstudiante: session.email,
      nota: nota,
      correctas: correctas,
      total: total,
      estado: estado,
      aprobado: aprobado,
      tiempoEmpleado: tiempoEmpleado,
      porTiempoAgotado: porTiempoAgotado,
      tabSwitches: tabSwitches,
      sesion: session.sesion,
      fecha: fecha,
      review: review
    };

    const pdfResult = generateExamPdfAttachment(reportModel, pdfFilename);
    pdfMethod = pdfResult.method;
    const htmlBody = buildHtmlEmail(reportModel, Boolean(pdfResult.blob));

    const mailOptions = {
      to: CONFIG.DOCENTE_EMAIL,
      subject: asunto,
      body: cuerpoPlano,
      htmlBody: htmlBody,
      name: 'Simulador de Factorización'
    };
    if (session.email) mailOptions.replyTo = session.email;
    if (pdfResult.blob) mailOptions.attachments = [pdfResult.blob];

    MailApp.sendEmail(mailOptions);
    emailSent = true;
  } catch (mailErr) {
    emailError = mailErr && mailErr.message ? mailErr.message : String(mailErr);
  }

  return {
    nombre: session.nombre,
    apellido: session.apellido,
    nombreCompleto: nombreCompleto,
    paralelo: session.paralelo,
    emailEstudiante: session.email,
    correctas: correctas,
    total: total,
    nota: nota,
    aprobado: aprobado,
    estado: estado,
    tiempoEmpleado: tiempoEmpleado,
    tabSwitches: tabSwitches,
    sesion: session.sesion,
    fecha: fecha,
    asunto: asunto,
    cuerpoPlano: cuerpoPlano,
    emailSent: emailSent,
    emailError: emailError,
    pdfMethod: pdfMethod,
    review: review
  };
}

function getOrCreateSpreadsheet() {
  const props = PropertiesService.getScriptProperties();
  let ssId = CONFIG.SPREADSHEET_ID || props.getProperty('AUTO_FACT_SPREADSHEET_ID');
  let ss = null;
  if (ssId) {
    try { ss = SpreadsheetApp.openById(ssId); } catch (_) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create(CONFIG.SPREADSHEET_NAME);
    props.setProperty('AUTO_FACT_SPREADSHEET_ID', ss.getId());
  }
  let sheet = ss.getSheetByName('Resultados_Examenes');
  if (!sheet) {
    sheet = ss.getSheets()[0];
    sheet.setName('Resultados_Examenes');
    sheet.appendRow([
      'Fecha y Hora', 'Sesión', 'Nombre', 'Apellido', 'Paralelo',
      'Correo Estudiante', 'Nota (%)', 'Correctas', 'Estado',
      'Tiempo Empleado', 'Cambios de Pestaña', 'Detalle de Respuestas'
    ]);
    sheet.getRange(1, 1, 1, 12).setFontWeight('bold').setBackground('#3b0d22').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function saveResultToSheet(row) {
  const sheet = getOrCreateSpreadsheet();
  sheet.appendRow([
    row.fecha, row.sesion, row.nombre, row.apellido, row.paralelo,
    row.email, row.nota, row.correctas, row.estado,
    row.tiempoEmpleado, row.tabSwitches, row.detalleTexto
  ]);
}

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------------- Generador de PDF en LaTeX Real ----------------
function escapeLatexText(str) {
  return String(str || '')
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([#$%&_{}])/g, '\\$1')
    .replace(/\^/g, '\\textasciicircum{}')
    .replace(/~/g, '\\textasciitilde{}');
}

function formatTextSegmentToLatex(seg) {
  let s = String(seg || '');
  const tokens = [];
  s = s.replace(/<br\s*\/?>/gi, function () {
    tokens.push(' \\newline ');
    return '@@TOK' + (tokens.length - 1) + '@@';
  });
  s = s.replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) {
    tokens.push('\\textbf{' + escapeLatexText(inner) + '}');
    return '@@TOK' + (tokens.length - 1) + '@@';
  });
  s = s.replace(/<em>([\s\S]*?)<\/em>/gi, function (_, inner) {
    tokens.push('\\textit{' + escapeLatexText(inner) + '}');
    return '@@TOK' + (tokens.length - 1) + '@@';
  });
  s = s.replace(/<[^>]+>/g, '');
  s = escapeLatexText(s);
  for (let pass = 0; pass < 4 && /@@TOK\d+@@/.test(s); pass++) {
    s = s.replace(/@@TOK(\d+)@@/g, function (_, idx) {
      return tokens[Number(idx)] || '';
    });
  }
  return s;
}

function formatMixedToLatex(str) {
  const pre = String(str || '').replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) {
    return inner.indexOf('$') !== -1 ? inner : ('<strong>' + inner + '</strong>');
  });
  const parts = pre.split('$');
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) out += formatTextSegmentToLatex(parts[i]);
    else out += '$' + parts[i] + '$';
  }
  return out;
}

function buildLatexDocument(d) {
  const letters = ['A', 'B', 'C', 'D'];
  const statusColor = d.aprobado ? 'okgreen' : 'errred';

  const questionsTex = d.review.map(function (r) {
    const badge = r.correcta
      ? '\\textcolor{okgreen}{\\textbf{$\\checkmark$ Correcta}}'
      : '\\textcolor{errred}{\\textbf{$\\times$ Incorrecta}}';
    const borderCol = r.correcta ? 'okgreen' : 'errred';
    const bgCol = r.correcta ? 'okbg' : 'errbg';

    const stuLatex = (r.sel >= 0 && r.opts && r.opts[r.sel])
      ? ('\\textbf{' + letters[r.sel] + ')} ' + formatMixedToLatex(r.opts[r.sel]))
      : '\\textit{Sin responder}';
    const corrLatex = (r.opts && r.opts[r.ans])
      ? ('\\textbf{' + letters[r.ans] + ')} ' + formatMixedToLatex(r.opts[r.ans]))
      : escapeLatexText(r.respuestaCorrecta);

    return [
      '\\needspace{7\\baselineskip}',
      '\\noindent\\colorbox{' + bgCol + '}{\\parbox{\\dimexpr\\textwidth-2\\fboxsep\\relax}{%',
      '  \\textbf{Pregunta ' + r.numero + '} \\hfill \\textcolor{muted}{\\small ' + escapeLatexText(r.categoria) + '} \\quad ' + badge,
      '}}\\par\\vspace{4pt}',
      '\\noindent\\begin{tabular}{!{\\color{' + borderCol + '}\\vrule width 2.5pt}p{\\dimexpr\\textwidth-14pt\\relax}}',
      '\\textbf{Ejercicio:} ' + formatMixedToLatex(r.q) + ' \\\\[8pt]',
      '\\textbf{Respuesta del estudiante:} ' + stuLatex + ' \\\\[8pt]',
      (!r.correcta ? ('\\textbf{Respuesta correcta:} ' + corrLatex + ' \\\\[8pt]') : ''),
      '{\\small\\color{slate}\\textbf{Procedimiento:} ' + formatMixedToLatex(r.exp) + '}',
      '\\end{tabular}\\par\\vspace{10pt}'
    ].filter(Boolean).join('\n');
  }).join('\n\n');

  const summaryRows = [
    '\\rowcolor{cardbg}\\textbf{Estudiante:} & ' + escapeLatexText(d.nombreCompleto) + ' \\\\',
    d.paralelo ? ('\\textbf{Paralelo / Curso:} & ' + escapeLatexText(d.paralelo) + ' \\\\') : null,
    d.emailEstudiante ? ('\\textbf{Correo estudiante:} & ' + escapeLatexText(d.emailEstudiante) + ' \\\\') : null,
    '\\rowcolor{cardbg}\\textbf{Calificación:} & \\textcolor{' + statusColor + '}{\\large\\textbf{' + d.nota + '\\%}} (' + d.correctas + ' de ' + d.total + ' correctas) --- \\textcolor{' + statusColor + '}{\\textbf{' + escapeLatexText(d.estado) + '}} \\\\',
    '\\textbf{Tiempo empleado:} & ' + escapeLatexText(d.tiempoEmpleado + (d.porTiempoAgotado ? ' (tiempo agotado)' : '')) + ' \\\\',
    '\\rowcolor{cardbg}\\textbf{Cambios de pestaña:} & ' + d.tabSwitches + ' \\\\'
  ].filter(Boolean).join('\n');

  return [
    '\\documentclass[11pt,a4paper]{article}',
    '\\usepackage[utf8]{inputenc}',
    '\\usepackage[T1]{fontenc}',
    '\\usepackage{lmodern}',
    '\\usepackage[margin=1.8cm, top=2.1cm, bottom=2.1cm]{geometry}',
    '\\usepackage{amsmath, amssymb}',
    '\\usepackage[table]{xcolor}',
    '\\usepackage{booktabs, fancyhdr, needspace}',
    '',
    '\\definecolor{winedark}{HTML}{3B0D22}',
    '\\definecolor{slate}{HTML}{4A3F45}',
    '\\definecolor{muted}{HTML}{7A6D75}',
    '\\definecolor{okgreen}{HTML}{047857}',
    '\\definecolor{okbg}{HTML}{ECFDF5}',
    '\\definecolor{errred}{HTML}{B91C1C}',
    '\\definecolor{errbg}{HTML}{FEF2F2}',
    '\\definecolor{cardbg}{HTML}{FBF8FA}',
    '\\definecolor{linegray}{HTML}{E9DFE5}',
    '',
    '\\pagestyle{fancy}',
    '\\fancyhf{}',
    '\\lhead{\\small\\color{muted}Simulador de Factorización y Productos Notables --- Matemática Básica}',
    '\\rhead{\\small\\color{muted}Sesión ' + escapeLatexText(d.sesion) + '}',
    '\\cfoot{\\small\\color{muted}Página \\thepage}',
    '\\renewcommand{\\headrulewidth}{0.4pt}',
    '\\setlength{\\parindent}{0pt}',
    '',
    '\\begin{document}',
    '',
    '\\noindent\\colorbox{winedark}{\\parbox{\\dimexpr\\textwidth-2\\fboxsep\\relax}{%',
    '  \\vspace{6pt}',
    '  {\\color{white}\\Large\\textbf{Informe de Examen Final --- Factorización y Productos Notables}}\\\\[3pt]',
    '  {\\color{linegray}\\small Matemática Básica (UDR) $\\cdot$ Sesión ' + escapeLatexText(d.sesion) + ' $\\cdot$ ' + escapeLatexText(d.fecha) + '}',
    '  \\vspace{6pt}',
    '}}\\par\\vspace{12pt}',
    '',
    '\\noindent\\renewcommand{\\arraystretch}{1.35}',
    '\\begin{tabular}{p{4.3cm}p{12.1cm}}',
    '\\toprule',
    summaryRows,
    '\\bottomrule',
    '\\end{tabular}\\par\\vspace{14pt}',
    '',
    '{\\large\\bfseries\\color{winedark}Detalle de Ejercicios y Procedimientos}',
    '\\vspace{6pt}',
    '\\hrule',
    '\\vspace{10pt}',
    '',
    questionsTex,
    '',
    '\\end{document}'
  ].join('\n');
}

function generateExamPdfAttachment(d, pdfFilename) {
  try {
    const texSource = buildLatexDocument(d);
    const resp = UrlFetchApp.fetch('https://latex.ytotech.com/builds/sync', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        compiler: 'pdflatex',
        resources: [{ main: true, content: texSource }]
      }),
      muteHttpExceptions: true
    });
    const code = resp.getResponseCode();
    if (code >= 200 && code < 300) {
      const bytes = resp.getContent();
      if (bytes && bytes.length > 100 && bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70) {
        return {
          blob: resp.getBlob().setName(pdfFilename).setContentType('application/pdf'),
          method: 'pdflatex'
        };
      }
    }
  } catch (texErr) {
    Logger.log('Aviso pdflatex remoto, usando respaldo PDF HTML: ' + texErr);
  }

  try {
    const pdfHtml = buildVisualPdfHtml(d);
    const pdfBlob = Utilities.newBlob(pdfHtml, 'text/html', pdfFilename.replace(/\.pdf$/i, '.html'))
      .getAs('application/pdf')
      .setName(pdfFilename);
    return { blob: pdfBlob, method: 'html_pdf_fallback' };
  } catch (pdfErr) {
    Logger.log('Error generando PDF respaldo: ' + pdfErr);
    return { blob: null, method: 'none' };
  }
}

// ---------------- Renderizador Visual HTML para Correo y PDF Respaldo ----------------
function parseLatexToVisualHtml(tex) {
  let i = 0;
  function readGroup() {
    while (i < tex.length && tex[i] === ' ') i++;
    if (tex[i] === '{') {
      i++;
      let depth = 1, start = i;
      while (i < tex.length && depth > 0) {
        if (tex[i] === '{') depth++;
        else if (tex[i] === '}') depth--;
        i++;
      }
      return tex.slice(start, i - 1);
    }
    if (tex[i] === '\\') {
      const start = i++;
      while (i < tex.length && /[a-zA-Z]/.test(tex[i])) i++;
      return tex.slice(start, i);
    }
    return tex[i++] || '';
  }

  let out = '';
  while (i < tex.length) {
    const ch = tex[i];
    if (ch === '\\') {
      i++;
      if (tex[i] === '%' || tex[i] === '$' || tex[i] === ';' || tex[i] === ',') {
        out += (tex[i] === ';' || tex[i] === ',') ? '&nbsp;' : esc(tex[i]);
        i++;
        continue;
      }
      let cmd = '';
      while (i < tex.length && /[a-zA-Z]/.test(tex[i])) cmd += tex[i++];
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
        const num = readGroup();
        const den = readGroup();
        out += '<table cellpadding="0" cellspacing="0" style="display:inline-table;vertical-align:middle;margin:0 3px;border-collapse:collapse;line-height:1.15;">' +
          '<tr><td style="text-align:center;border-bottom:1.2px solid #1f171c;padding:0 4px 2px;font-size:0.9em;">' + parseLatexToVisualHtml(num) + '</td></tr>' +
          '<tr><td style="text-align:center;padding:2px 4px 0;font-size:0.9em;">' + parseLatexToVisualHtml(den) + '</td></tr>' +
          '</table>';
      } else if (cmd === 'sqrt') {
        let indexHtml = '';
        while (i < tex.length && tex[i] === ' ') i++;
        if (tex[i] === '[') {
          i++;
          let idxStart = i;
          while (i < tex.length && tex[i] !== ']') i++;
          const idxStr = tex.slice(idxStart, i);
          if (tex[i] === ']') i++;
          indexHtml = '<sup style="font-size:0.68em;margin-right:-2px;">' + esc(idxStr) + '</sup>';
        }
        const body = readGroup();
        out += '<span style="white-space:nowrap;">' + indexHtml + '&radic;<span style="border-top:1.2px solid #1f171c;padding:1px 3px 0 2px;display:inline-block;">' + parseLatexToVisualHtml(body) + '</span></span>';
      } else if (cmd === 'boxed') {
        out += '<span style="border:1.3px solid #1f171c;padding:2px 6px;border-radius:4px;display:inline-block;background:#ffffff;">' + parseLatexToVisualHtml(readGroup()) + '</span>';
      } else if (cmd === 'square') {
        out += '<span style="display:inline-block;width:13px;height:13px;border:1.4px solid #6b1638;vertical-align:middle;margin:0 2px;"></span>';
      } else if (cmd === 'text') {
        out += '<span style="font-style:normal;">' + esc(readGroup()) + '</span>';
      } else if (cmd === 'cdot') { out += ' &middot; ';
      } else if (cmd === 'div') { out += ' &divide; ';
      } else if (cmd === 'times') { out += ' &times; ';
      } else if (cmd === 'pm') { out += ' &plusmn; ';
      } else if (cmd === 'mp') { out += ' &#8723; ';
      } else if (cmd === 'neq') { out += ' &ne; ';
      } else if (cmd === 'Rightarrow') { out += ' &rArr; ';
      } else if (cmd === 'left' || cmd === 'right') {
        // omit
      } else if (cmd) {
        out += esc(cmd);
      }
    } else if (ch === '^') {
      i++;
      out += '<sup style="font-size:0.74em;">' + parseLatexToVisualHtml(readGroup()) + '</sup>';
    } else if (ch === '_') {
      i++;
      out += '<sub style="font-size:0.74em;">' + parseLatexToVisualHtml(readGroup()) + '</sub>';
    } else if (ch === '{' || ch === '}') {
      i++;
    } else {
      out += esc(ch);
      i++;
    }
  }
  return out;
}

function renderMixedMathHtml(text) {
  const pre = String(text || '').replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) {
    return inner.indexOf('$') !== -1 ? inner : ('<strong>' + inner + '</strong>');
  });
  const parts = pre.split('$');
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      let seg = parts[i];
      const tokens = [];
      seg = seg.replace(/<br\s*\/?>/gi, function () { tokens.push('<br>'); return '@@T' + (tokens.length - 1) + '@@'; });
      seg = seg.replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) { tokens.push('<strong>' + esc(inner) + '</strong>'); return '@@T' + (tokens.length - 1) + '@@'; });
      seg = seg.replace(/<em>([\s\S]*?)<\/em>/gi, function (_, inner) { tokens.push('<em>' + esc(inner) + '</em>'); return '@@T' + (tokens.length - 1) + '@@'; });
      seg = esc(seg);
      for (let pass = 0; pass < 4 && /@@T\d+@@/.test(seg); pass++) {
        seg = seg.replace(/@@T(\d+)@@/g, function (_, idx) { return tokens[Number(idx)] || ''; });
      }
      out += seg;
    } else {
      out += '<span style="font-family:Cambria Math,Georgia,Times New Roman,serif;font-size:1.06em;color:#1f171c;">' +
        parseLatexToVisualHtml(parts[i]) + '</span>';
    }
  }
  return out;
}

function buildQuestionCardsHtml(d) {
  const letters = ['A', 'B', 'C', 'D'];
  return d.review.map(function (r) {
    const borderCol = r.correcta ? '#059669' : '#dc2626';
    const headBg = r.correcta ? '#ecfdf5' : '#fef2f2';
    const badgeText = r.correcta ? '&#10003; Correcta' : '&#10005; Incorrecta';

    const stuHtml = (r.sel >= 0 && r.opts && r.opts[r.sel])
      ? ('<strong>' + letters[r.sel] + ')</strong> ' + renderMixedMathHtml(r.opts[r.sel]))
      : '<em style="color:#7a6d75;">Sin responder</em>';
    const corrHtml = (r.opts && r.opts[r.ans])
      ? ('<strong>' + letters[r.ans] + ')</strong> ' + renderMixedMathHtml(r.opts[r.ans]))
      : esc(r.respuestaCorrecta);

    return '<div style="border:1px solid #e9dfe5;border-left:4px solid ' + borderCol + ';border-radius:8px;margin-bottom:14px;overflow:hidden;page-break-inside:avoid;">' +
      '<div style="background:' + headBg + ';padding:8px 14px;border-bottom:1px solid #e9dfe5;font-size:13px;">' +
      '<strong style="color:#1f171c;">Pregunta ' + r.numero + '</strong>' +
      '<span style="color:#7a6d75;margin-left:8px;">&middot; ' + esc(r.categoria) + '</span>' +
      '<span style="float:right;font-weight:700;color:' + borderCol + ';">' + badgeText + '</span>' +
      '</div>' +
      '<div style="padding:12px 14px;background:#ffffff;font-size:13.5px;line-height:1.7;">' +
      '<div style="margin-bottom:8px;"><strong style="color:#4a3f45;">Ejercicio:</strong> ' + renderMixedMathHtml(r.q) + '</div>' +
      '<div style="margin-bottom:6px;"><strong style="color:#4a3f45;">Respondido:</strong> ' + stuHtml + '</div>' +
      (!r.correcta ? ('<div style="margin-bottom:6px;"><strong style="color:#047857;">Respuesta correcta:</strong> ' + corrHtml + '</div>') : '') +
      '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #d5c7d0;font-size:12.5px;color:#574b52;">' +
      '<strong>Procedimiento:</strong> ' + renderMixedMathHtml(r.exp) +
      '</div></div></div>';
  }).join('');
}

function buildVisualPdfHtml(d) {
  const badgeColor = d.aprobado ? '#047857' : '#b91c1c';
  return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><style>body{font-family:Helvetica,Arial,sans-serif;color:#1f171c;margin:0;padding:18px 22px;font-size:13px;}</style></head><body>' +
    '<div style="background:#3b0d22;color:#ffffff;padding:18px 22px;border-radius:8px;margin-bottom:16px;">' +
    '<div style="font-size:19px;font-weight:700;">Informe de Examen Final &middot; Factorizaci&oacute;n y Productos Notables</div>' +
    '<div style="font-size:12px;opacity:0.85;margin-top:4px;">Matem&aacute;tica B&aacute;sica (UDR) &middot; Sesi&oacute;n ' + esc(d.sesion) + ' &middot; ' + esc(d.fecha) + '</div>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:13px;border:1px solid #e9dfe5;">' +
    '<tr style="background:#fbf8fa;"><td style="padding:8px 12px;color:#574b52;width:180px;"><strong>Estudiante:</strong></td><td style="padding:8px 12px;">' + esc(d.nombreCompleto) + '</td></tr>' +
    (d.paralelo ? '<tr><td style="padding:8px 12px;color:#574b52;"><strong>Paralelo / Curso:</strong></td><td style="padding:8px 12px;">' + esc(d.paralelo) + '</td></tr>' : '') +
    (d.emailEstudiante ? '<tr style="background:#fbf8fa;"><td style="padding:8px 12px;color:#574b52;"><strong>Correo estudiante:</strong></td><td style="padding:8px 12px;">' + esc(d.emailEstudiante) + '</td></tr>' : '') +
    '<tr><td style="padding:8px 12px;color:#574b52;"><strong>Calificaci&oacute;n:</strong></td><td style="padding:8px 12px;"><strong style="font-size:16px;color:' + badgeColor + ';">' + d.nota + '%</strong> (' + d.correctas + ' de ' + d.total + ' correctas) &mdash; <strong style="color:' + badgeColor + ';">' + esc(d.estado) + '</strong></td></tr>' +
    '<tr style="background:#fbf8fa;"><td style="padding:8px 12px;color:#574b52;"><strong>Tiempo empleado:</strong></td><td style="padding:8px 12px;">' + esc(d.tiempoEmpleado) + (d.porTiempoAgotado ? ' (tiempo agotado)' : '') + '</td></tr>' +
    '<tr><td style="padding:8px 12px;color:#574b52;"><strong>Cambios de pesta&ntilde;a:</strong></td><td style="padding:8px 12px;">' + d.tabSwitches + '</td></tr>' +
    '</table>' +
    '<h3 style="margin:0 0 12px;font-size:15px;color:#3b0d22;">Detalle de ejercicios y procedimientos</h3>' +
    buildQuestionCardsHtml(d) +
    '</body></html>';
}

function buildHtmlEmail(d, hasPdfAttachment) {
  const badgeColor = d.aprobado ? '#047857' : '#b91c1c';
  const badgeBg = d.aprobado ? '#ecfdf5' : '#fef2f2';

  return '<div style="font-family:Segoe UI,Helvetica,Arial,sans-serif;max-width:720px;margin:0 auto;color:#1f171c;background:#fbf8fa;padding:16px;">' +
    '<div style="background:#3b0d22;color:#ffffff;padding:22px 26px;border-radius:12px 12px 0 0;">' +
    '<h2 style="margin:0;font-size:20px;font-weight:700;">Informe de Examen Final &middot; Factorizaci&oacute;n y Productos Notables</h2>' +
    '<p style="margin:5px 0 0;opacity:0.85;font-size:13px;">Matem&aacute;tica B&aacute;sica (UDR) &middot; Sesi&oacute;n ' + esc(d.sesion) + ' &middot; ' + esc(d.fecha) + '</p>' +
    '</div>' +
    '<div style="border:1px solid #e9dfe5;border-top:none;padding:22px 26px;border-radius:0 0 12px 12px;background:#ffffff;">' +
    '<div style="background:' + badgeBg + ';border:1px solid ' + badgeColor + ';border-radius:10px;padding:14px 18px;margin-bottom:18px;">' +
    '<div style="font-size:13px;color:#574b52;margin-bottom:2px;">Resultado obtenido por <strong>' + esc(d.nombreCompleto) + '</strong></div>' +
    '<div style="font-size:24px;font-weight:800;color:' + badgeColor + ';">' + d.nota + '% <span style="font-size:15px;font-weight:600;">(' + d.correctas + ' de ' + d.total + ' correctas &mdash; ' + esc(d.estado) + ')</span></div>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:13.5px;">' +
    '<tr><td style="padding:6px 0;color:#574b52;width:170px;"><strong>Estudiante:</strong></td><td>' + esc(d.nombreCompleto) + '</td></tr>' +
    (d.paralelo ? '<tr><td style="padding:6px 0;color:#574b52;"><strong>Paralelo / Curso:</strong></td><td>' + esc(d.paralelo) + '</td></tr>' : '') +
    (d.emailEstudiante ? '<tr><td style="padding:6px 0;color:#574b52;"><strong>Correo estudiante:</strong></td><td>' + esc(d.emailEstudiante) + '</td></tr>' : '') +
    '<tr><td style="padding:6px 0;color:#574b52;"><strong>Tiempo empleado:</strong></td><td>' + esc(d.tiempoEmpleado) + (d.porTiempoAgotado ? ' (tiempo agotado)' : '') + '</td></tr>' +
    '<tr><td style="padding:6px 0;color:#574b52;"><strong>Cambios de pesta&ntilde;a:</strong></td><td>' + d.tabSwitches + '</td></tr>' +
    '</table>' +
    (hasPdfAttachment
      ? '<div style="background:#fdf2f8;border:1px solid #fbcfe8;color:#9d174d;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:20px;">' +
        '<strong>&#128206; PDF en LaTeX adjunto:</strong> Abre el archivo PDF adjunto en este correo para ver o imprimir el informe oficial con tipograf&iacute;a matem&aacute;tica profesional.' +
        '</div>'
      : '') +
    '<h3 style="margin:0 0 12px;font-size:15px;color:#3b0d22;border-bottom:2px solid #e9dfe5;padding-bottom:6px;">Detalle de preguntas y procedimientos</h3>' +
    buildQuestionCardsHtml(d) +
    '</div></div>';
}

function latexATextoPlano(texto) {
  let s = String(texto).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
  s = s.replace(/\$\$/g, '').replace(/\\\$/g, '$').replace(/\$/g, '');
  s = s.replace(/\\left/g, '').replace(/\\right/g, '').replace(/\\;/g, ' ').replace(/\\,/g, ' ');
  s = s.replace(/\\cdot/g, ' * ').replace(/\\div/g, ' / ').replace(/\\times/g, ' x ').replace(/\\pm/g, ' +- ');
  s = s.replace(/\\square_1/g, '[1]').replace(/\\square_2/g, '[2]').replace(/\\square/g, '[ ]');
  s = s.replace(/\\ge/g, '>=').replace(/\\le/g, '<=').replace(/\\neq/g, '!=').replace(/\\Rightarrow/g, '=>').replace(/\\%/g, '%');
  return s.replace(/\\[dt]?frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, 'raiz_$1($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
    .replace(/\\boxed\{([^}]+)\}/g, '$1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\{/g, '(').replace(/\}/g, ')').replace(/\s+/g, ' ').trim();
}
