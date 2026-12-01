import { estado, salvar } from './store.js';
import { esc } from './ui.js';
import { ESC, TONS as TONS_RAW, MUSICAS, nivelDe, parseAcordes } from './music-data.js';

const GRAUS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const FUNC = ['T', 'S', 'T', 'S', 'D', 'T', 'D'];
const CHAR = ['😴', '🚶', '☕', '🚶', '🏃', '☕', '🏃'];
const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const TONS = TONS_RAW;
const FN = {
  T: { n: 'Descanso', s: 'Tônica', i: '😴' },
  S: { n: 'Movimento', s: 'Subdominante', i: '🚶' },
  D: { n: 'Urgência', s: 'Dominante', i: '🏃' }
};
const DESC = [
  'É a "casa": ponto de chegada, tudo relaxa.',
  'Prepara o V: movimento suave, costuma vir antes da urgência.',
  'Descanso "flutuante": parece casa, mas é mais suave e instável.',
  'Abre a porta: movimento, sai de casa sem tensão.',
  'Pede para voltar ao I: é a urgência.',
  'Descanso melancólico: a "casa" em tom triste (relativa menor).',
  'Tensão máxima: instável, quer resolver no I.'
];
const TEND = [
  'É a nota de casa: descanso total.',
  'Instável: tende a descer para o 1 (ou subir ao 3).',
  'Estável e doce: descanso colorido.',
  'Instável: tende a descer para o 3.',
  'Quase-descanso: forte e firme, sustenta o tom.',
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
  funcao: 'Você ouve o tom (I–IV–V–I) e depois um acorde. Sinta: é descanso, movimento ou urgência?',
  grau: 'Ouça o tom e depois um acorde. Qual grau ele é (I, ii, iii, IV, V, vi, vii°)?',
  nota: 'Ouça o tom e depois uma nota. Qual é o grau da escala (1 a 7)?',
  prog: 'Ouça o tom e depois uma sequência de acordes (muitas vêm de músicas conhecidas). Toque os graus na ordem em que ouviu.'
};
const ND = {
  funcao: '1: I, IV e V · 2: + ii e vi · 3: os 7 graus',
  grau: '1: I, IV e V · 2: + ii e vi · 3: os 7 graus',
  nota: '1: notas 1, 3 e 5 · 2: notas 1 a 5 · 3: notas 1 a 7',
  prog: '1: só I, IV e V · 2: + ii e vi · 3: mais combinações (com iii)'
};

// Sequências de 4 acordes tiradas das músicas, para o exercício de progressões
const LOOPS = MUSICAS.map(s => ({ p: s.g.slice(0, 4), nome: s.nome }));
const chave = p => p.join('');
const nomesDe = p => [...new Set(LOOPS.filter(l => chave(l.p) === chave(p)).map(l => l.nome))];
const poolProg = n => [...NIV[n].p, ...LOOPS.filter(l => nivelDe(l.p) <= n).map(l => l.p)];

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
let ac, mestre;
const ctx = () => {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  if (!mestre) { mestre = ac.createGain(); mestre.connect(ac.destination); }
  return ac;
};
const pararSom = () => { if (mestre) { mestre.disconnect(); mestre = null; } };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function nota(m, t, dur) {
  const a = ctx(), g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.14, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [['triangle', 1], ['sine', 2]].forEach(([tp, mult]) => {
    const o = a.createOscillator();
    o.type = tp; o.frequency.value = hz(m) * mult;
    o.connect(g); o.start(t); o.stop(t + dur + 0.05);
  });
  g.connect(mestre);
}
function tocar(seq) {
  const a = ctx(); let t = a.currentTime + 0.08;
  seq.forEach(s => { s.notas.forEach(m => nota(m, t, s.dur * 1.1)); t += s.dur; });
}
// Um compasso de "música": baixo nos tempos 1 e 3, acorde em cada batida
function compasso(T, g, t, bar) {
  const [baixo, ...ac3] = acordeMidi(T, g), b = bar / 4;
  nota(baixo, t, bar * 0.45); nota(baixo, t + 2 * b, bar * 0.45);
  for (let i = 0; i < 4; i++) ac3.forEach(m => nota(m, t + i * b, b * 0.9));
}
const acd = (T, g, dur) => ({ notas: acordeMidi(T, g), dur });
const cadencia = T => [0, 3, 4, 0].map((g, i) => acd(T, g, i === 3 ? 1.4 : 0.75));
const notaSeq = (T, d) => [{ notas: [48 + kk(T.k) + 12 + ESC[d]], dur: 1.5 }];
const pausa = d => ({ notas: [], dur: d });
const pick = a => a[Math.floor(Math.random() * a.length)];

// Quadro de acordes (a "parede" do vídeo): blocos coloridos por função
function quadro(s, o = {}) {
  const T = tom(TONS.find(t => t[0] === s.tom) || TONS[0]);
  return `<div class="trilha-acordes">${s.g.map((g, i) => {
    const vis = o.rev === true || (Array.isArray(o.rev) && o.rev[i]);
    const marca = o.marca ? `<div class="marca ${o.marca[i] ? 'ok' : 'no'}">${o.marca[i] ? '✓' : '✗'}</div>` : '';
    return `<div class="col"><div class="bl ${vis ? 'f' + FUNC[g] : 'oculto'} ${o.i === i ? 'atual' : ''}"><small>${i + 1}</small>
      <b>${vis ? nomeAcorde(T, g) : '?'}</b><span>${vis ? GRAUS[g] : ''}</span><em>${vis ? CHAR[g] : ''}</em>${o.i === i ? '<u class="ponteiro">👆</u>' : ''}</div>${marca}</div>`;
  }).join('')}</div>`;
}

// ---------- Tela ----------
export function render(el) {
  const M = () => estado.musica;
  if (!M().minhas) M().minhas = [];
  let aba = 'mapa', T = tom(TONS[0]), Q = null, sess = { ok: 0, n: 0, on: false, fim: false }, prog = [];
  let P = { id: MUSICAS[0].id, bpm: 70, modo: null, i: -1, resp: [], rev: [], ok: 0, fim: false, seq: [] };
  let timers = [];
  const abas = [['mapa', '🗺️ Mapa'], ['musicas', '🎵 Músicas'], ['funcao', '⚡ Função'], ['grau', '🔢 Grau do acorde'], ['nota', '🎯 Nota do campo'], ['prog', '🔁 Progressões']];
  const mc = () => el.querySelector('#mc');
  const todas = () => [...MUSICAS, ...M().minhas];
  const cur = () => todas().find(s => s.id === P.id) || todas()[0];
  const tomDe = s => tom(TONS.find(t => t[0] === s.tom) || TONS[0]);

  function parar() {
    timers.forEach(clearTimeout); timers = [];
    pararSom(); P.modo = null; P.i = -1;
  }

  function desenhar() {
    el.innerHTML = `<div class="abas">${abas.map(([k, t]) => `<button class="aba ${k === aba ? 'on' : ''}" data-aba="${k}">${t}</button>`).join('')}</div><div id="mc"></div>`;
    if (aba === 'mapa') mapa(); else if (aba === 'musicas') musicas(); else treino();
  }

  // ----- Aba Mapa -----
  function mapa() {
    mc().innerHTML = `
    <div class="box"><h3>O mapa do campo harmônico</h3>
      <p class="mut">Toque em cada bloco para ouvir. Em todo tom a história é a mesma: só mudam os nomes dos acordes.</p>
      <div class="chips">${TONS.map(t => `<button class="chip ${t[0] === T.nome ? 'on' : ''}" data-tom="${t[0]}">${t[0]}</button>`).join('')}</div>
      <div class="mapa">${GRAUS.map((g, i) => `<button class="bl f${FUNC[i]}" data-play="${i}"><small>${i + 1}</small><b>${nomeAcorde(T, i)}</b><span>${g}</span><em>${CHAR[i]}</em></button>`).join('')}</div>
      <div class="legenda"><span class="fT">Tônica – descanso</span><span class="fS">Subdominante – movimento</span><span class="fD">Dominante – urgência</span></div>
      <button class="btn pri" data-cad="1">▶ Ouvir cadência I–IV–V–I</button></div>
    <div class="box"><h3>Um personagem para cada função</h3>
      <p>😴 <b class="fT">Descanso total (I)</b>: dormindo na cama. É a "casa", onde tudo termina.</p>
      <p>☕ <b class="fT">Descanso leve (iii e vi)</b>: sentado tomando café. Parece casa, mas dá para levantar.</p>
      <p>🚶 <b class="fS">Movimento (ii e IV)</b>: caminhando. Saiu de casa, sem pressa e sem tensão.</p>
      <p>🏃 <b class="fD">Urgência (V e vii°)</b>: correndo contra o relógio. Precisa voltar para casa, e logo.</p>
      <p class="mut">Ideia inspirada no vídeo: associar cada acorde a uma cena ajuda o ouvido a "sentir" a função antes de saber o nome.</p></div>
    <div class="box"><h3>Como estudar com músicas</h3><ol>
      <li>Na aba <b>Músicas</b>, escolha uma e ouça com o ponteiro, sentindo cada acorde como um personagem.</li>
      <li>Repita no <b>desafio sem ponteiro</b> até acertar a maioria das funções.</li>
      <li>Depois ouça a gravação original e aponte você mesmo os graus no mapa.</li>
      <li>Adicione as músicas que você toca e treine com elas.</li></ol></div>`;
  }

  // ----- Aba Músicas -----
  function fnBotoes() {
    const r = P.resp[P.i];
    return `<div class="opcoes">${['T', 'S', 'D'].map(f => `<button class="opc ${r === f ? 'sel' : ''}" data-fn="${f}" ${r !== undefined ? 'disabled' : ''}>${FN[f].i} ${FN[f].n}<br><small>${FN[f].s}</small></button>`).join('')}</div>`;
  }

  function musicas() {
    const s = cur(), st = M().stats.musicas || { c: 0, e: 0 };
    let h = '';
    if (P.fim) {
      const marca = P.seq.map((g, k) => P.resp[k] === FUNC[g]);
      h = `<div class="box"><h3>Resultado: ${P.ok}/${P.seq.length}</h3>
        <p class="mut">${esc(s.nome)} · tom ${s.tom} · ${P.bpm} BPM</p>
        ${quadro(s, { rev: true, marca })}
        <p>${P.ok / P.seq.length >= 0.8 ? 'Muito bem! Tente aumentar o andamento ou escolher outra música.' : 'Ouça de novo com o ponteiro e refaça o desafio.'}</p>
        <div class="chips"><button class="btn pri" data-modo="desafio">🔁 Tentar de novo</button><button class="btn" data-modo="ouvir">👆 Ouvir com ponteiro</button><button class="btn ghost" data-voltar="1">‹ Voltar</button></div></div>`;
    } else if (P.modo) {
      const g = P.i >= 0 ? P.seq[P.i] : null, idx = P.i >= 0 ? P.i % s.g.length : -1;
      const rev = P.modo === 'ouvir' ? true : s.g.map((_, k) => !!P.rev[k]);
      h = `<div class="box"><h3>${esc(s.nome)} <span class="mut">· tom ${s.tom}</span></h3>
        <p class="mut">${P.modo === 'ouvir' ? `Ouça e acompanhe o ponteiro. Volta ${Math.floor(Math.max(P.i, 0) / s.g.length) + 1}/2.` : 'Desafio: quando o acorde tocar, toque na função dele antes que o próximo comece.'}</p>
        ${quadro(s, { i: idx, rev })}
        ${P.i < 0 ? '<p class="grande">Prepare-se…</p>' : P.modo === 'ouvir' ? `<p class="grande f${FUNC[g]}">${CHAR[g]} ${FN[FUNC[g]].n}</p>` : fnBotoes()}
        <button class="btn ghost" data-parar="1">⏹ Parar</button></div>`;
    } else {
      h = `<div class="box"><h3>Escolha uma música</h3>
        <div class="chips">${todas().map(x => `<button class="chip ${x.id === s.id ? 'on' : ''}" data-song="${x.id}">${esc(x.nome)}</button>`).join('')}</div>
        <p class="mut">${esc(s.art || 'Minha música')} · tom ${s.tom} · nível ${nivelDe(s.g)}</p>
        ${quadro(s, { rev: true })}
        <div class="lin"><span>Andamento (BPM)</span><div class="step"><button class="btn" data-bpm="-5">−</button><b>${P.bpm}</b><button class="btn" data-bpm="5">+</button></div></div>
        <div class="chips"><button class="btn pri" data-modo="ouvir">👆 Ouvir e seguir o ponteiro</button><button class="btn" data-modo="desafio">🎯 Desafio sem ponteiro</button></div>
        <p class="mut">Desafios: ${st.c} acertos · ${st.e} erros.</p>
        ${s.art ? '<p class="mut">Harmonia simplificada (acordes principais do trecho inicial), tocada com os sons do app e não com a gravação original. Versões e tons podem variar: confira de ouvido.</p>' : ''}</div>
        <div class="box"><h3>Adicionar minha música</h3>
        <p class="mut">Digite os acordes na ordem, separados por espaço. Eles precisam ser do campo harmônico do tom escolhido.</p>
        <label>Nome</label><input id="sn" class="inp" maxlength="60" placeholder="Nome da música">
        <label>Tom</label><select id="st" class="inp">${TONS.map(t => `<option>${t[0]}</option>`).join('')}</select>
        <label>Acordes</label><input id="sa" class="inp" placeholder="A Bm C#m D E F#m" autocapitalize="off" autocorrect="off">
        <button class="btn pri" data-addsong="1">Adicionar</button><p id="sm" class="mut"></p>
        ${M().minhas.length ? `<h3 style="margin-top:14px">Minhas músicas</h3>${M().minhas.map(x => `<div class="lin"><span>${esc(x.nome)} <span class="mut">· ${x.tom}</span></span><button class="btn" data-delsong="${x.id}">Excluir</button></div>`).join('')}` : ''}</div>`;
    }
    mc().innerHTML = h;
    const at = mc().querySelector('.bl.atual');
    if (at && at.scrollIntoView) at.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }

  function iniciarMusica(modo) {
    const s = cur(), Ts = tomDe(s), bar = 240 / P.bpm, lead = 1.2;
    parar();
    const seq = modo === 'ouvir' ? [...s.g, ...s.g] : [...s.g];
    const t0 = ctx().currentTime + lead;
    seq.forEach((g, i) => compasso(Ts, g, t0 + i * bar, bar));
    P = { ...P, modo, i: -1, resp: [], rev: [], ok: 0, fim: false, seq };
    musicas();
    seq.forEach((g, i) => timers.push(setTimeout(() => passo(i), (lead + i * bar) * 1000)));
    timers.push(setTimeout(fimMusica, (lead + seq.length * bar) * 1000));
  }
  const fechar = i => { P.rev[i] = true; if (P.resp[i] === FUNC[P.seq[i]]) P.ok++; };
  function passo(i) { if (P.modo === 'desafio' && i > 0) fechar(i - 1); P.i = i; musicas(); }
  function fimMusica() {
    timers = [];
    if (P.modo === 'desafio') {
      fechar(P.seq.length - 1);
      const st = M().stats.musicas = M().stats.musicas || { c: 0, e: 0 };
      st.c += P.ok; st.e += P.seq.length - P.ok; salvar();
      P.fim = true;
    }
    P.modo = null; P.i = -1; musicas();
  }
  function responderFn(f) {
    if (P.modo !== 'desafio' || P.i < 0 || P.resp[P.i] !== undefined) return;
    P.resp[P.i] = f; musicas();
  }
  function addSong() {
    const nome = el.querySelector('#sn').value.trim(), tomN = el.querySelector('#st').value, txt = el.querySelector('#sa').value;
    const msg = t => { el.querySelector('#sm').textContent = t; };
    if (!nome) return msg('Dê um nome para a música.');
    const { out, erro } = parseAcordes(tomN, txt);
    if (erro.length) return msg('Estes acordes não são do campo harmônico de ' + tomN + ': ' + erro.join(', '));
    if (out.length < 2 || out.length > 32) return msg('Use de 2 a 32 acordes.');
    const s = { id: 'u' + Date.now(), nome, tom: tomN, g: out, acordes: txt.trim() };
    M().minhas = [...M().minhas, s]; P.id = s.id; salvar(); musicas();
  }

  // ----- Exercícios (função, grau, nota, progressão) -----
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
    else Q = { p: pick(poolProg(M().nivel)) };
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
      const ns = nomesDe(Q.p);
      if (ns.length) exp += ` Sequência parecida com a do início de: ${ns.map(esc).join(', ')}.`;
    }
    Q.resp = r; Q.ok = ok; Q.exp = exp;
    const st = M().stats[aba] = M().stats[aba] || { c: 0, e: 0 };
    if (ok) { st.c++; sess.ok++; } else st.e++;
    sess.n++; salvar(); treino();
  }

  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.aba) { parar(); aba = d.aba; Q = null; sess = { ok: 0, n: 0, on: false, fim: false }; P.fim = false; desenhar(); }
    else if (d.tom) { T = tom(TONS.find(t => t[0] === d.tom)); mapa(); }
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
    else if (d.song) { P.id = d.song; musicas(); }
    else if (d.bpm) { P.bpm = Math.max(40, Math.min(140, P.bpm + +d.bpm)); musicas(); }
    else if (d.modo) iniciarMusica(d.modo);
    else if (d.parar) { parar(); musicas(); }
    else if (d.fn) responderFn(d.fn);
    else if (d.addsong) addSong();
    else if (d.delsong) {
      M().minhas = M().minhas.filter(s => s.id !== d.delsong);
      if (P.id === d.delsong) P.id = MUSICAS[0].id;
      salvar(); musicas();
    }
    else if (d.voltar) { P.fim = false; musicas(); }
  };

  desenhar();
  return () => { el.onclick = null; parar(); };
}
