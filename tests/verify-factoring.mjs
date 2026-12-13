import '../factoring-engine.js';

const E = globalThis.FactoringEngine;
if (!E || !Array.isArray(E.TEMPLATES)) {
  throw new Error('FactoringEngine no se cargó correctamente.');
}

console.log(`Verificando ${E.TEMPLATES.length} plantillas x 300 iteraciones cada una...`);

function checkBalancedDollars(str, ctx) {
  const unescaped = str.replace(/\\\$/g, '');
  const count = (unescaped.match(/\$/g) || []).length;
  if (count % 2 !== 0) {
    throw new Error(`Delimitadores $ desbalanceados en ${ctx}: ${str}`);
  }
}

// Evaluador numérico de expresiones polinómicas/fraccionarias LaTeX simples para comprobar identidad algebraica real
const TEST_VARS = { a: 2.31, b: 1.73, c: 2.91, d: 1.47, k: 3.17, m: 2.53, n: 1.89, p: 2.11, q: 1.63, w: 2.07, x: 2.71, y: 1.59, z: 1.37 };

function latexExprToJs(tex) {
  let s = tex.trim();
  if (s.startsWith('$') && s.endsWith('$')) s = s.slice(1, -1).trim();
  // Si tiene "=" o "y" (doble recuadro) no es una única expresión evaluable
  if (s.includes('=') || s.includes('\\square')) return null;

  s = s.replace(/\\left/g, '').replace(/\\right/g, '');
  // Convertir \dfrac{A}{B} recursivamente
  for (let pass = 0; pass < 5; pass++) {
    s = s.replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
  }
  // Convertir potencias ^{n} y ^n
  s = s.replace(/\^\{([^{}]+)\}/g, '**($1)').replace(/\^(\d)/g, '**$1');
  // Insertar multiplicación implícita entre número/variable/) y variable/(
  s = s.replace(/(\d)([a-z(])/g, '$1*$2');
  s = s.replace(/(\))([a-z0-9(])/g, '$1*$2');
  // Separar variables adyacentes como xy, mn, pq, a^2b^2
  for (let pass = 0; pass < 6; pass++) {
    s = s.replace(/([a-z])([a-z(])/g, '$1*$2');
  }
  return s;
}

function evalLatex(tex) {
  const js = latexExprToJs(tex);
  if (!js) return null;
  try {
    const fn = new Function(...Object.keys(TEST_VARS), `return (${js});`);
    const v = fn(...Object.values(TEST_VARS));
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  } catch (_) {
    return null;
  }
}

let totalGenerated = 0;
let algebraicVerified = 0;

for (const tpl of E.TEMPLATES) {
  for (let i = 0; i < 300; i++) {
    const raw = tpl.generate();
    totalGenerated++;

    if (!raw.q || !raw.exp || !Array.isArray(raw.opts) || raw.opts.length !== 4) {
      throw new Error(`Estructura inválida en ${tpl.id}`);
    }

    const allText = [raw.q, raw.exp, ...raw.opts].join(' ');
    if (/NaN|undefined|Infinity|null/i.test(allText)) {
      throw new Error(`Valor inválido en ${tpl.id}: ${allText}`);
    }
    if (/\+\s*-|-\s*\+/.test(allText)) {
      throw new Error(`Signos dobles feos (+ - o - +) en ${tpl.id}: ${allText}`);
    }

    checkBalancedDollars(raw.q, `${tpl.id}.q`);
    checkBalancedDollars(raw.exp, `${tpl.id}.exp`);
    raw.opts.forEach((o, idx) => checkBalancedDollars(o, `${tpl.id}.opts[${idx}]`));

    // Verificar unicidad de texto
    const uniqueText = new Set(raw.opts);
    if (uniqueText.size !== 4) {
      throw new Error(`Opciones repetidas en ${tpl.id}: ${JSON.stringify(raw.opts)}`);
    }

    // Verificar equivalencia algebraica real para las 13 plantillas de desarrollo/factorización directa
    if (tpl.cat !== 'Completar Identidades') {
      const m = raw.q.match(/\$([^$]+)\$/);
      if (m) {
        const promptVal = evalLatex(m[1]);
        const optVals = raw.opts.map(evalLatex);
        if (promptVal !== null && optVals.every((v) => v !== null)) {
          const scale = Math.max(1, Math.abs(promptVal));
          if (Math.abs(promptVal - optVals[0]) / scale > 1e-7) {
            throw new Error(
              `INCORRECTO MATEMÁTICAMENTE en ${tpl.id}: enunciado=${m[1]} (${promptVal}) != respuesta=${raw.opts[0]} (${optVals[0]})`
            );
          }
          for (let j = 1; j < 4; j++) {
            if (Math.abs(optVals[0] - optVals[j]) / scale < 1e-7) {
              throw new Error(
                `Distractor algebraicamente EQUIVALENTE a la correcta en ${tpl.id}: ${raw.opts[0]} == ${raw.opts[j]}`
              );
            }
          }
          // También verificar que los 3 distractores sean distintos entre sí algebraicamente
          for (let a = 1; a < 4; a++) {
            for (let b = a + 1; b < 4; b++) {
              const s2 = Math.max(1, Math.abs(optVals[a]), Math.abs(optVals[b]));
              if (Math.abs(optVals[a] - optVals[b]) / s2 < 1e-7) {
                throw new Error(
                  `Dos distractores algebraicamente equivalentes en ${tpl.id}: ${raw.opts[a]} == ${raw.opts[b]}`
                );
              }
            }
          }
          algebraicVerified++;
        }
      }
    }
  }
}

const examSet = E.generarConjunto(10);
if (examSet.length !== 10) throw new Error('generarConjunto(10) no devolvió 10 preguntas');
if (new Set(examSet.map((x) => x.templateId)).size !== 10) throw new Error('Plantillas repetidas en examen');
if (new Set(examSet.map((x) => x.cat)).size !== 6) throw new Error('Faltan categorías en el examen');

console.log(`✓ OK: ${totalGenerated} ejercicios verificados (${algebraicVerified} validados por equivalencia algebraica exacta) en ${E.TEMPLATES.length} plantillas.`);
