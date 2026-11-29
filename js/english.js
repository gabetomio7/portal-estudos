import { estado, salvar, dataStr } from './store.js';
import { BANCO } from './english-data.js';
import { perguntarIA, temIA } from './ai.js';
import { esc } from './ui.js';

const NIV = ['', 'A1', 'A2', 'B1', 'B2', 'C1'];
const CATS = ['Tempos verbais', 'Preposições', 'Vocabulário', 'Phrasal verbs', 'Estrutura'];
const E = () => estado.ingles;
const emb = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const prep = q => ({ ...q, opts: emb(q.o.map((t, i) => ({ t, ok: i === q.a }))) });
const pct = c => { const s = E().stats[c]; const t = s ? s.c + s.e : 0; return t ? Math.round(100 * s.c / t) : null; };
const base = c => (pct(c) === null ? 50 : pct(c));
const fracas = () => [...CATS].sort((a, b) => base(a) - base(b));
const todas = () => [...BANCO, ...E().extras];

function montarPratica() {
  const lv = E().nivel, pool = todas().filter(q => Math.abs(q.nv - lv) <= 1);
  const novas = pool.filter(q => !E().vistas.includes(q.id)), src = novas.length >= 8 ? novas : pool;
  const foco = fracas().slice(0, 2);
  const a = emb(src.filter(q => foco.includes(q.cat))).slice(0, 5);
  const b = emb(src.filter(q => !a.includes(q))).slice(0, 8 - a.length);
  return emb([...a, ...b]).map(prep);
}
const montarNivel = () => [1, 2, 3, 4, 5].flatMap(n => emb(BANCO.filter(q => q.nv === n)).slice(0, 3)).map(prep);

export function render(el) {
  let Z = null, msg = '';

  function inicio() {
    const n = E().nivel;
    if (!n) {
      el.innerHTML = `<div class="box"><h3>Vamos descobrir seu nível</h3>
        <p>São 15 perguntas, das mais fáceis às mais difíceis. Responda sem pesquisar: o objetivo é achar seus pontos fracos.</p>
        <button class="btn pri" data-ir="nivel">▶ Fazer o teste de nível</button></div>`;
      return;
    }
    const f = fracas().slice(0, 2);
    el.innerHTML = `<div class="box"><p class="mut">Seu nível atual</p><h2>${NIV[n]}</h2><h3>Acertos por assunto</h3>
      ${CATS.map(c => { const p = pct(c); return `<div class="lin"><span>${c}</span><span class="mut">${p === null ? 'sem dados' : p + '%'}</span></div><div class="barra"><i style="width:${p || 0}%"></i></div>`; }).join('')}
      <p class="mut">Foco do treino: <b>${f.join(' e ')}</b></p></div>
      <div class="box"><div class="chips"><button class="btn pri" data-ir="pratica">▶ Praticar (8 questões)</button>
        <button class="btn" data-ir="ia">✨ Exercícios novos com IA</button>
        <button class="btn ghost" data-ir="nivel">🎯 Refazer teste de nível</button></div>
      ${temIA() ? '' : '<p class="mut">Para gerar exercícios novos com IA, adicione sua chave em Ajustes.</p>'}
      <p id="msg" class="mut">${esc(msg)}</p></div>`;
  }

  function iniciar(lista, tipo) { Z = { lista, tipo, i: 0, ok: 0, certas: [], resp: null }; quiz(); }

  function quiz() {
    if (Z.i >= Z.lista.length) return fim();
    const q = Z.lista[Z.i], feito = Z.resp !== null;
    const rot = { nivel: 'Teste de nível', pratica: 'Prática', ia: 'Exercícios com IA' }[Z.tipo];
    el.innerHTML = `<div class="box"><div class="prog">${rot} · ${Z.i + 1}/${Z.lista.length} · <span class="chip sm">${q.cat}</span></div>
      <p class="q">${esc(q.q)}</p>
      <div class="opcoes">${q.opts.map((o, k) => `<button class="opc ${feito ? (o.ok ? 'ok' : (k === Z.resp ? 'bad' : '')) : ''}" data-r="${k}" ${feito ? 'disabled' : ''}>${esc(o.t)}</button>`).join('')}</div>
      ${feito ? `<div class="fb ${q.opts[Z.resp].ok ? 'ok' : 'bad'}">${q.opts[Z.resp].ok ? '✅ Certo!' : '❌ Errou.'} ${esc(q.w || '')}</div>
        <button class="btn pri" data-prox="1">${Z.i + 1 >= Z.lista.length ? 'Ver resultado' : 'Próxima ›'}</button>` : ''}</div>`;
  }

  function responder(k) {
    if (Z.resp !== null) return;
    const q = Z.lista[Z.i], ok = q.opts[k].ok;
    Z.resp = k; Z.certas.push(ok); if (ok) Z.ok++;
    const cat = CATS.includes(q.cat) ? q.cat : 'Estrutura';
    const s = E().stats[cat] = E().stats[cat] || { c: 0, e: 0 };
    if (ok) s.c++; else s.e++;
    if (q.id) E().vistas = [...E().vistas, q.id].slice(-30);
    salvar(); quiz();
  }

  function fim() {
    const total = Z.lista.length; let extra = '';
    if (Z.tipo === 'nivel') {
      const ac = {}; Z.lista.forEach((q, i) => { if (Z.certas[i]) ac[q.nv] = (ac[q.nv] || 0) + 1; });
      let n = 1; for (let l = 1; l <= 5; l++) if ((ac[l] || 0) >= 2) n = l;
      E().nivel = n; extra = `Nível estimado: <b>${NIV[n]}</b>. Seus pontos fracos já guiam a prática.`;
    } else if (Z.tipo === 'pratica') {
      const r = Z.ok / total;
      if (r >= 0.85 && E().nivel < 5) { E().nivel++; extra = `🎉 Você subiu para <b>${NIV[E().nivel]}</b>!`; }
      else if (r <= 0.35 && E().nivel > 1) { E().nivel--; extra = `Vamos reforçar a base: nível ajustado para <b>${NIV[E().nivel]}</b>.`; }
      else extra = 'Nível mantido. Continue firme.';
    }
    E().historico = [...E().historico, { d: dataStr(), tipo: Z.tipo, ok: Z.ok, total }].slice(-30);
    salvar();
    el.innerHTML = `<div class="box"><h2>${Z.ok}/${total} acertos</h2><p>${extra}</p>
      <button class="btn pri" data-ir="home">‹ Voltar</button></div>`;
  }

  async function ia() {
    if (!temIA()) { msg = 'Adicione a chave da API em Ajustes.'; return inicio(); }
    const b = el.querySelector('[data-ir="ia"]'); b.disabled = true; b.textContent = '⏳ Gerando…';
    try {
      const foco = fracas().slice(0, 2).join(', ');
      const txt = await perguntarIA({
        system: 'Você cria exercícios de inglês para um falante de português do Brasil. Responda SOMENTE com JSON válido, sem texto extra e sem markdown.',
        mensagens: [{ role: 'user', content: `Crie 6 questões de múltipla escolha de nível ${NIV[E().nivel]}, focadas em: ${foco}. Formato: [{"cat":"uma de: ${CATS.join(' | ')}","q":"enunciado em inglês, com ___ na lacuna","o":["opção","opção","opção"],"a":índice_da_correta,"w":"explicação curta em português"}]. Varie os temas.` }],
        max: 1800
      });
      const arr = JSON.parse(txt.slice(txt.indexOf('['), txt.lastIndexOf(']') + 1));
      const novas = arr.filter(x => x && typeof x.q === 'string' && Array.isArray(x.o) && x.o.length >= 2 && Number.isInteger(x.a) && x.a >= 0 && x.a < x.o.length)
        .slice(0, 8).map((x, i) => ({ id: 'x' + Date.now() + i, cat: CATS.includes(x.cat) ? x.cat : 'Estrutura', nv: E().nivel, q: x.q, o: x.o.map(String), a: x.a, w: String(x.w || '') }));
      if (!novas.length) throw new Error('A IA não devolveu exercícios válidos. Tente de novo.');
      E().extras = [...E().extras, ...novas].slice(-60); salvar();
      iniciar(novas.map(prep), 'ia');
    } catch (e) { msg = e.message; inicio(); }
  }

  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.ir === 'nivel') iniciar(montarNivel(), 'nivel');
    else if (d.ir === 'pratica') iniciar(montarPratica(), 'pratica');
    else if (d.ir === 'ia') ia();
    else if (d.ir === 'home') { msg = ''; inicio(); }
    else if (d.r !== undefined) responder(+d.r);
    else if (d.prox) { Z.i++; Z.resp = null; quiz(); }
  };

  inicio();
  return () => { el.onclick = null; };
}
