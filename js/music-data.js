// Teoria básica e biblioteca de músicas do módulo de Música.
// Graus: 0=I, 1=ii, 2=iii, 3=IV, 4=V, 5=vi, 6=vii°
export const ESC = [0, 2, 4, 5, 7, 9, 11];
export const TONS = [['C', 0], ['G', 7], ['D', 2], ['A', 9], ['E', 4], ['F', 5], ['Bb', 10], ['Eb', 3]];

// Harmonia simplificada (acordes principais do trecho inicial), tocada com sons do app.
// Não é a gravação original: versões e tons podem variar.
export const MUSICAS = [
  { id: 's1', nome: 'Let It Be', art: 'The Beatles', tom: 'C', g: [0, 4, 5, 3, 0, 4, 3, 0] },
  { id: 's2', nome: 'No Woman, No Cry', art: 'Bob Marley', tom: 'C', g: [0, 4, 5, 3, 0, 4, 5, 3] },
  { id: 's3', nome: 'Stand By Me', art: 'Ben E. King', tom: 'A', g: [0, 5, 3, 4, 0, 5, 3, 4] },
  { id: 's4', nome: 'Hallelujah', art: 'Leonard Cohen', tom: 'C', g: [0, 5, 0, 5, 3, 4, 0, 4] },
  { id: 's5', nome: 'Canon em Ré', art: 'Pachelbel', tom: 'D', g: [0, 4, 5, 2, 3, 0, 3, 4] },
  { id: 's6', nome: 'Perfect', art: 'Ed Sheeran', tom: 'G', g: [0, 5, 3, 4, 0, 5, 3, 4] },
  { id: 's7', nome: 'Someone Like You', art: 'Adele', tom: 'A', g: [0, 4, 5, 3, 0, 4, 5, 3] },
  { id: 's8', nome: "Knockin' on Heaven's Door", art: 'Bob Dylan', tom: 'G', g: [0, 4, 1, 0, 4, 3] },
  { id: 's9', nome: "Can't Help Falling in Love", art: 'Elvis Presley', tom: 'C', g: [0, 2, 5, 3, 0, 4, 5, 3] },
  { id: 's10', nome: 'Autumn Leaves', art: 'Standard de jazz', tom: 'Bb', g: [1, 4, 0, 3, 1, 4, 0, 3] },
  { id: 's11', nome: 'Johnny B. Goode', art: 'Chuck Berry (blues de 12 compassos)', tom: 'Bb', g: [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4] }
];

// Nível pelo tipo de grau usado: 1 = I, IV, V · 2 = + ii, vi · 3 = + iii, vii°
export const nivelDe = g => (g.some(x => x === 2 || x === 6) ? 3 : g.some(x => x === 1 || x === 5) ? 2 : 1);

// Converte "A Bm C#m D" (num tom) em graus. Devolve { out: graus, erro: acordes fora do campo }.
// Confere também a qualidade: no campo maior, I/IV/V são maiores, ii/iii/vi menores e vii° diminuto.
const NOTAS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = ['M', 'm', 'm', 'M', 'M', 'm', 'd'];
export function parseAcordes(tomNome, texto) {
  const t = TONS.find(x => x[0] === tomNome) || TONS[0];
  const out = [], erro = [];
  String(texto).split(/[\s|,;]+/).filter(Boolean).forEach(tk => {
    const m = tk.match(/^([A-Ga-g])([#b]?)/);
    if (!m) { erro.push(tk); return; }
    const pc = (NOTAS[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) - t[1] + 120) % 12;
    const g = ESC.indexOf(pc);
    const resto = tk.slice(m[0].length).split('/')[0];
    const q = /^(dim|°|o|m7b5|ø)/.test(resto) ? 'd' : /^(m(?!aj)|min|-)/.test(resto) ? 'm' : 'M';
    if (g < 0 || QUAL[g] !== q) erro.push(tk); else out.push(g);
  });
  return { out, erro };
}
