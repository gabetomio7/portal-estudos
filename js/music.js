import { estado, salvar } from './store.js';

const ESC = [0, 2, 4, 5, 7, 9, 11];
const GRAUS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const FUNC = ['T', 'S', 'T', 'S', 'D', 'T', 'D'];
const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const TONS = [['C', 0], ['G', 7], ['D', 2], ['A', 9], ['E', 4], ['F', 5], ['Bb', 10], ['Eb', 3]];
const FN = {
  T: { n: 'Repouso', s: 'Tônica', i: '😌' },
  S: { n: 'Movimento', s: 'Subdominante', i: '🚶' },
  D: { n: 'Urgência', s: 'Dominante', i: '⚡' }
};
const DESC = [
  'É a "casa": ponto de chegada, tudo relaxa.',
  'Prepara o V: movimento suave, costuma vir antes da urgência.',
  'Repouso "flutuante": parece casa, mas é mais suave e instável.',
  'Abre a porta: movimento, sai de casa sem tensão.',
  'Pede para voltar ao I: é a urgência.',
  'Repouso melancólico: a "casa" em tom triste (relativa menor).',
  'Tensão máxima: instável, quer resolver no I.'
];
const TEND = [
  'É a nota de casa: repouso total.',
  'Instável: tende a descer para o 1 (ou subir ao 3).',
  'Estável e doce: repouso colorido.',
  'Instável: tende a descer para o 3.',
  'Quase-repouso: forte e firme, sustenta o tom.',
  'Meio instável: tende a descer para o 5.',
  'Sensível: pede para subir ao 1 (urgência).'
];
const NIV = {
  1: { g: [0, 3, 4], n: [0, 2, 4], p: [[0, 3, 4, 0], [0, 4, 3, 0], [0, 3, 0, 4], [0, 0, 3, 4]] },
  2: { g: [0, 1, 3, 4, 5], n: [0, 1, 2, 3, 4], p: [[0, 4, 5, 3], [5, 3, 0, 4], [0, 5, 3, 4], [0, 3, 5, 4], [1, 4, 0, 0]] },
  3: { g: [0, 1, 2, 3, 4, 5, 6], n: [0, 1, 2, 3, 4, 5, 6], p: [[0, 2, 5, 3], [0, 2, 3, 4], [5, 1, 4, 0], [0, 5, 1, 4], [0, 2, 1, 4], [3, 4, 2, 5]] }
};
const TIT = { funcao: 'Descanso, movimento ou urgência?', grau: 'Qual é o grau do acorde?', nota: 'Qual é a nota do campo?', prog: 'Monte a progressão' };
const DS = {
  funcao: 'Você ouve o tom (I–IV–V–I) e depois um acorde. Sinta: é repouso, movimento ou urgência?',
  grau: 'Ouça o tom e depois um acorde. Qual grau ele é (I, ii, iii, IV, V, vi, vii°)?',
  nota: 'Ouça o tom e depois uma nota. Qual é o grau da escala (1 a 7)?',
  prog: 'Ouça o tom e depois uma sequência de acordes. Toque os graus na ordem em que ouviu.'
};
const ND = {
  funcao: '1: I, IV e V · 2: + ii e vi · 3: os 7 graus',
  grau: '1: I, IV e V · 2: + ii e vi · 3: os 7 graus',
  nota: '1: notas 1, 3 e 5 · 2: notas 1 a 5 · 3: notas 1 a 7',
  prog: '1: só I, IV e V · 2: + ii e vi · 3: mais combinações (com iii)'
};

// ---------- Teoria ----------
const tom = t => ({ nome: t[0], k: t[1], b: t[0].includes('b') || t[0] === 'F' });
const kk = k => (k > 6 ? k - 12 : k);
const nomeAcorde = (T, g) => (T.b ? FL : SH)[(T.k + ESC[g]) % 12] + (g === 1 || g === 2 || g === 5 ? 'm' : g === 6 ? '°' : '');
const acordeMidi = (T, g) => {
  const t = 48 + kk(T.k);
  const n = [0, 2, 4].map(i => t + ESC[(g + i) % 7] + 12 * Math.floor((g + i) / 7));
  return [n[0] - 12, ...n];
};

// ---------- Som (Web Audio, sem arquivos) ----------
let ac;
const ctx = () => {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  return ac;
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function nota(m, t, dur) {
  const a = ctx(), g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.16, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [['triangle', 1], ['sine', 2]].forEach(([tp, mult]) => {
    const o = a.createOscillator();
    o.type = tp; o.frequency.value = hz(m) * mult;
    o.connect(g); o.start(t); o.stop(t + dur + 0.05);
  });
  g.connect(a.destination);
}
function tocar(seq) {
  const a = ctx(); let t = a.currentTime + 0.08;
  seq.forEach(s => { s.notas.forEach(m => nota(m, t, s.dur * 1.1)); t += s.dur; });
}
const acd = (T, g, dur) => ({ notas: acordeMidi(T, g), dur });
const cadencia = T => [0, 3, 4, 0].map((g, i) => acd(T, g, i === 3 ? 1.4 : 0.75));
const notaSeq = (T, d) => [{ notas: [48 + kk(T.k) + 12 + ESC[d]], dur: 1.5 }];
const pausa = d => ({ notas: [], dur: d });
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- Tela ----------
export function render(el) {
  const M = () => estado.musica;
  let aba = 'aprender', T = tom(TONS[0]), Q = null, sess = { ok: 0, n: 0, on: false, fim: false }, prog = [];
  const abas = [['aprender', '📚 Aprender'], ['funcao', '⚡ Função'], ['grau', '🔢 Grau do acorde'], ['nota', '🎯 Nota do campo'], ['prog', '🔁 Progressões']];
  const mc = () => el.querySelector('#mc');

  function desenhar() {
    el.innerHTML = `<div class="abas">${abas.map(([k, t]) => `<button class="aba ${k === aba ? 'on' : ''}" data-aba="${k}">${t}</button>`).join('')}</div><div id="mc"></div>`;
    if (aba === 'aprender') aprender(); else treino();
  }

  function aprender() {
    mc().innerHTML = `
    <div class="box"><h3>As 3 funções do campo harmônico</h3>
      <p><b class="fT">😌 Repouso (tônica: I, vi, iii)</b> — a "casa". Onde a música descansa.</p>
      <p><b class="fS">🚶 Movimento (subdominante: IV, ii)</b> — sai de casa, sem pressa e sem tensão.</p>
      <p><b class="fD">⚡ Urgência (dominante: V, vii°)</b> — tensão que pede para voltar para casa.</p>
      <p class="mut">Caminho mais comum: repouso → movimento → urgência → repouso (I → IV → V → I).</p></div>
    <div class="box"><h3>Escolha o tom e ouça cada acorde</h3>
      <div class="chips">${TONS.map(t => `<button class="chip ${t[0] === T.nome ? 'on' : ''}" data-tom="${t[0]}">${t[0]}</button>`).join('')}</div>
      <div class="acordes">${GRAUS.map((g, i) => `<button class="acorde f${FUNC[i]}" data-play="${i}"><b>${g}</b><span>${nomeAcorde(T, i)}</span><small>${FN[FUNC[i]].n}</small></button>`).join('')}</div>
      <button class="btn pri" data-cad="1">▶ Ouvir cadência I–IV–V–I</button></div>
    <div class="box"><h3>Como tirar música de ouvido</h3><ol>
      <li>Ache a "casa": cantarole até achar a nota onde a música descansa. Esse é o 1 (tônica).</li>
      <li>Teste primeiro o I, o IV e o V: muita música vive só neles.</li>
      <li>A cada troca de acorde, pergunte: é repouso, movimento ou urgência? Isso reduz as opções.</li>
      <li>Acorde menor que soa "de casa" costuma ser o vi (ou o iii). Se prepara o V, pode ser o ii.</li>
      <li>Treine 10 minutos por dia: ouvido melhora com repetição curta e diária.</li></ol></div>`;
  }

  function treino() {
    const s = M().stats[aba] || { c: 0, e: 0 };
    if (!sess.on) {
      mc().innerHTML = `<div class="box"><h3>${TIT[aba]}</h3><p class="mut">${DS[aba]}</p>
        <p>Nível</p><div class="chips">${[1, 2, 3].map(n => `<button class="chip ${M().nivel === n ? 'on' : ''}" data-nivel="${n}">${n}</button>`).join('')}</div>
        <p class="mut">${ND[aba]}</p><p class="mut">Total: ${s.c} acertos · ${s.e} erros</p>
        ${sess.fim ? `<p class="fb ok">Série concluída: <b>${sess.ok}/${sess.n}</b>${sess.ok >= 9 && M().nivel < 3 ? ' — que tal subir de nível?' : ''}</p>` : ''}
        <button class="btn pri" data-iniciar="1">▶ Começar série de 10</button></div>`;
      return;
    }
    const N = NIV[M().nivel], feito = Q.resp !== null;
    let perg = '', ops = '';
    if (aba === 'funcao') {
      perg = 'Esse acorde soa como…';
      ops = ['T', 'S', 'D'].map(f => `<button class="opc ${feito && f === FUNC[Q.g] ? 'ok' : ''}" data-resp="${f}">${FN[f].i} ${FN[f].n}<br><small>${FN[f].s}</small></button>`).join('');
    } else if (aba === 'grau') {
      perg = 'Qual é o grau desse acorde?';
      ops = N.g.map(g => `<button class="opc ${feito && g === Q.g ? 'ok' : ''}" data-resp="${g}">${GRAUS[g]}</button>`).join('');
    } else if (aba === 'nota') {
      perg = 'Qual é o grau dessa nota?';
      ops = N.n.map(d => `<button class="opc ${feito && d === Q.d ? 'ok' : ''}" data-resp="${d}">${d + 1}</button>`).join('');
    } else {
      perg = `Toque os ${Q.p.length} graus, na ordem:`;
      ops = N.g.map(g => `<button class="opc" data-resp="${g}" ${feito ? 'disabled' : ''}>${GRAUS[g]}</button>`).join('');
    }
    const slots = aba === 'prog'
      ? `<div class="slots">${Q.p.map((_, i) => `<div class="slot">${feito ? GRAUS[Q.p[i]] : (prog[i] !== undefined ? GRAUS[prog[i]] : '')}</div>`).join('')}</div>${feito ? '' : '<button class="btn ghost" data-limpar="1">Apagar</button>'}`
      : '';
    mc().innerHTML = `<div class="box"><div class="prog">Pergunta ${Math.min(sess.n + (feito ? 0 : 1), 10)}/10 · acertos ${sess.ok}</div>
      <div class="chips"><button class="btn" data-ouvir="1">🔁 Ouvir de novo</button><button class="btn ghost" data-cad="1">🎹 Só o tom</button></div>
      <p class="q">${perg}</p>${slots}<div class="opcoes">${ops}</div>
      ${feito ? `<div class="fb ${Q.ok ? 'ok' : 'bad'}">${Q.ok ? '✅ Acertou!' : '❌ Não foi dessa vez.'} ${Q.exp}</div>
        <button class="btn pri" data-prox="1">${sess.n >= 10 ? 'Ver resultado' : 'Próxima ›'}</button>` : ''}</div>`;
  }

  function nova() {
    const N = NIV[M().nivel];
    T = tom(pick(TONS)); prog = [];
    if (aba === 'funcao' || aba === 'grau') Q = { g: pick(N.g) };
    else if (aba === 'nota') Q = { d: pick(N.n) };
    else Q = { p: pick(N.p) };
    Q.resp = null; ouvir();
  }

  function ouvir() {
    const base = [...cadencia(T), pausa(0.5)];
    const alvo = aba === 'nota' ? notaSeq(T, Q.d) : aba === 'prog' ? Q.p.map(g => acd(T, g, 1.1)) : [acd(T, Q.g, 1.6)];
    tocar([...base, ...alvo]);
  }

  function responder(r) {
    if (Q.resp !== null) return;
    let ok, exp;
    if (aba === 'funcao') {
      ok = r === FUNC[Q.g];
      exp = `${GRAUS[Q.g]} (${nomeAcorde(T, Q.g)}) é ${FN[FUNC[Q.g]].n.toLowerCase()} (${FN[FUNC[Q.g]].s}). ${DESC[Q.g]}`;
    } else if (aba === 'grau') {
      ok = +r === Q.g;
      exp = `Era o ${GRAUS[Q.g]} (${nomeAcorde(T, Q.g)}) no tom de ${T.nome}. ${DESC[Q.g]}`;
    } else if (aba === 'nota') {
      ok = +r === Q.d;
      exp = `Era o grau ${Q.d + 1}. ${TEND[Q.d]}`;
    } else {
      prog.push(+r);
      if (prog.length < Q.p.length) return treino();
      ok = prog.join() === Q.p.join();
      exp = `Resposta: ${Q.p.map(g => GRAUS[g]).join(' – ')} (${Q.p.map(g => nomeAcorde(T, g)).join(' – ')} em ${T.nome}).`;
    }
    Q.resp = r; Q.ok = ok; Q.exp = exp;
    const st = M().stats[aba] = M().stats[aba] || { c: 0, e: 0 };
    if (ok) { st.c++; sess.ok++; } else st.e++;
    sess.n++; salvar(); treino();
  }

  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.aba) { aba = d.aba; Q = null; sess = { ok: 0, n: 0, on: false, fim: false }; desenhar(); }
    else if (d.tom) { T = tom(TONS.find(t => t[0] === d.tom)); aprender(); }
    else if (d.play !== undefined) tocar([acd(T, +d.play, 1.6)]);
    else if (d.cad) tocar(cadencia(T));
    else if (d.nivel) { M().nivel = +d.nivel; salvar(); treino(); }
    else if (d.iniciar) { sess = { ok: 0, n: 0, on: true, fim: false }; nova(); treino(); }
    else if (d.ouvir) ouvir();
    else if (d.resp !== undefined) responder(d.resp);
    else if (d.limpar) { prog = []; treino(); }
    else if (d.prox) {
      if (sess.n >= 10) { sess.on = false; sess.fim = true; Q = null; } else nova();
      treino();
    }
  };

  desenhar();
  return () => { el.onclick = null; };
}
