import * as S from './store.js';
import * as musica from './music.js';
import * as ingles from './english.js';
import * as biblia from './bible.js';
import { fmt, esc } from './ui.js';
import { provedor } from './ai.js';

const rotas = { musica, ingles, biblia };
const SUB = { musica: 'Campo harmônico e ouvido', ingles: 'Seu nível, prática focada', biblia: 'Temas e personagens' };

// Ilustrações em SVG, uma por módulo (usam a cor do módulo)
const ARTE = {
  musica: `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 70h180M10 90h180M10 110h180M10 130h180M10 150h180" opacity=".45"/><circle cx="52" cy="130" r="11" fill="currentColor" stroke="none"/><path d="M63 130V62"/><circle cx="104" cy="110" r="11" fill="currentColor" stroke="none"/><path d="M115 110V52"/><circle cx="156" cy="90" r="11" fill="currentColor" stroke="none"/><path d="M167 90V40"/></svg>`,
  ingles: `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M30 40h140a14 14 0 0 1 14 14v70a14 14 0 0 1-14 14H96l-34 28v-28H30a14 14 0 0 1-14-14V54a14 14 0 0 1 14-14z" opacity=".55"/><text x="100" y="116" text-anchor="middle" font-size="72" font-weight="800" fill="currentColor" stroke="none" font-family="Bricolage Grotesque,sans-serif">Aa</text></svg>`,
  biblia: `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M50 180V90a50 50 0 0 1 100 0v90z" opacity=".6"/><path d="M72 180V94a28 28 0 0 1 56 0v86" opacity=".45"/><path d="M100 14v22M40 36l14 16M160 36l-14 16M16 82l20 6M184 82l-20 6"/><path d="M100 98v52M78 122h44"/></svg>`
};
const IC = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  musica: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  ingles: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  biblia: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M9 8h7"/>',
  ajustes: '<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'
};
const NAV = [['', 'Início', 'home', '--tx'], ['musica', 'Música', 'musica', '--mus'], ['ingles', 'Inglês', 'ingles', '--ing'], ['biblia', 'Bíblia', 'biblia', '--bib'], ['ajustes', 'Ajustes', 'ajustes', '--tx']];

const app = document.getElementById('app');
app.innerHTML = `<nav id="nav" aria-label="Navegação">${NAV.map(([r, n, i, c]) =>
  `<a href="#/${r}" data-r="${r || 'home'}" style="--n:var(${c})"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg>${n}</a>`).join('')}</nav><div id="tela"></div>`;
const tela = document.getElementById('tela');
const $ = s => document.querySelector(s);
let limpar = null;

function home() {
  const mods = Object.entries(S.MODULOS), hj = S.dia(), seq = S.sequencia();
  const hora = new Date().getHours(), saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const dataTxt = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const feitos = mods.filter(([m]) => hj[m].feito).length;
  const o = S.estado.dias[S.ontem()];
  const ont = o ? `<span class="pts">${mods.map(([m, v]) => `<i class="dot ${o[m] && o[m].feito ? 'on' : ''}" style="--c:var(${v.cor})"></i>`).join('')}</span>` : 'sem registro';
  const raios = { musica: 86, ingles: 64, biblia: 42 };
  const arcos = mods.map(([m, v]) => {
    const r = raios[m], c = 2 * Math.PI * r, p = Math.min(1, hj[m].seg / (S.minimo(m) * 60));
    return `<circle cx="100" cy="100" r="${r}" class="trilha"/><circle cx="100" cy="100" r="${r}" class="arco" transform="rotate(-90 100 100)" style="stroke:var(${v.cor});stroke-dasharray:${c};stroke-dashoffset:${c}" data-off="${c * (1 - p)}"/>`;
  }).join('');

  let total = 0;
  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const x = S.estado.dias[S.dataStr(d)];
    if (x) mods.forEach(([m]) => { total += (x[m] && x[m].seg) || 0; });
    dias.push(`<div class="dia ${i === 0 ? 'hoje' : ''}"><small>${d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small><b>${d.getDate()}</b>
      <span class="pts">${mods.map(([m, v]) => `<i class="dot ${x && x[m] && x[m].feito ? 'on' : ''}" style="--c:var(${v.cor})"></i>`).join('')}</span></div>`);
  }
  const tm = Math.round(total / 60), tmTxt = tm >= 60 ? Math.floor(tm / 60) + 'h ' + (tm % 60) + 'min' : tm + ' min';

  tela.innerHTML = `
  <section class="hero">
    <div><p class="lead cap">${dataTxt}</p><h1>${saud}</h1>
      <div class="chips"><span class="chip">🔥 ${seq} dia${seq === 1 ? '' : 's'} seguido${seq === 1 ? '' : 's'}</span><span class="chip">Ontem ${ont}</span></div>
      <ul class="leg">${mods.map(([m, v]) => `<li style="--c:var(${v.cor})"><i></i>${v.nome}<span>${fmt(hj[m].seg)} / ${S.minimo(m)} min</span></li>`).join('')}</ul></div>
    <svg class="anel" viewBox="0 0 200 200" role="img" aria-label="${feitos} de 3 módulos concluídos hoje">${arcos}
      <text class="anel-n" x="100" y="106">${feitos}/3</text><text class="anel-l" x="100" y="126">concluídos</text></svg>
  </section>
  <h2 class="sec">Seus módulos</h2>
  <section class="mods">${mods.map(([m, v]) => {
    const x = hj[m], min = S.minimo(m), p = Math.min(100, Math.round(100 * x.seg / (min * 60)));
    return `<a class="mod g-${m}" href="#/${m}" style="--c:var(${v.cor})"><span class="pill ${x.feito ? 'ok' : 'nao'}">${x.feito ? '✓ Feito' : 'Não feito'}</span>
      <div class="arte">${ARTE[m]}</div><h2>${v.nome}</h2><p>${SUB[m]}</p>
      <div class="barra"><i style="width:${p}%"></i></div><p class="tm">${fmt(x.seg)} de ${min} min</p></a>`;
  }).join('')}</section>
  <h2 class="sec">Últimos 7 dias <span class="mut">· ${tmTxt} estudados</span></h2>
  <section class="semana">${dias.join('')}</section>
  <p class="mut" id="sync" style="margin-top:18px">${esc(S.statusSync.msg)}</p>`;

  requestAnimationFrame(() => requestAnimationFrame(() =>
    document.querySelectorAll('.arco').forEach(a => { a.style.strokeDashoffset = a.dataset.off; })));
}

function tempo(m) {
  const t = $('#tempo'); if (!t) return;
  const x = S.dia()[m], min = S.minimo(m), p = Math.min(100, 100 * x.seg / (min * 60));
  t.innerHTML = `<span>⏱ ${fmt(x.seg)} / ${min} min</span><div class="barra"><i style="width:${p}%"></i></div>
    <b class="st ${x.feito ? 'ok' : 'nao'}">${x.feito ? '✓ Feito' : 'Não feito'}</b>`;
}
S.aoTick(tempo);

function ajustes() {
  const c = S.cfg();
  tela.innerHTML = `
  <header class="faixa g-ajustes"><div class="faixa-txt"><h1>Ajustes</h1><p class="lead">Metas, sincronização e IA</p></div></header>
  <div class="box"><h3>Meta mínima por módulo (minutos/dia)</h3>
    ${Object.entries(S.MODULOS).map(([m, v]) => `<div class="lin"><span>${v.icone} ${v.nome}</span>
      <div class="step"><button class="btn" data-menos="${m}">−</button><b id="min-${m}">${S.minimo(m)}</b><button class="btn" data-mais="${m}">+</button></div></div>`).join('')}
    <p class="mut">Muda de 5 em 5 minutos. Os dias que você já cumpriu continuam cumpridos.</p></div>
  <div class="box"><h3>Sincronizar com o GitHub</h3>
    <label>Repositório privado de dados (usuario/repositorio)</label><input id="ghRepo" class="inp" value="${esc(c.ghRepo || '')}" placeholder="seuusuario/portal-estudos-dados" autocapitalize="off" autocorrect="off">
    <label>Branch</label><input id="ghBranch" class="inp" value="${esc(c.ghBranch || 'main')}" autocapitalize="off">
    <label>Arquivo</label><input id="ghArquivo" class="inp" value="${esc(c.ghArquivo || 'progresso.json')}" autocapitalize="off">
    <label>Token de acesso (fine-grained)</label><input id="ghToken" class="inp" type="password" value="${esc(c.ghToken || '')}" autocapitalize="off">
    <p class="mut">O token fica só neste aparelho, nunca no código nem no JSON.</p></div>
  <div class="box"><h3>IA (exercícios de inglês e estudo bíblico)</h3>
    <label>Provedor</label>
    <select id="provedor" class="inp"><option value="groq" ${provedor() === 'groq' ? 'selected' : ''}>Groq (gratuito)</option><option value="anthropic" ${provedor() === 'anthropic' ? 'selected' : ''}>Anthropic (pago)</option></select>
    <label>Chave da Groq (crie em console.groq.com/keys)</label><input id="groqKey" class="inp" type="password" value="${esc(c.groqKey || '')}" placeholder="gsk_..." autocapitalize="off">
    <label>Modelo da Groq</label><input id="groqModelo" class="inp" value="${esc(c.groqModelo || 'llama-3.3-70b-versatile')}" autocapitalize="off">
    <label>Chave da Anthropic (opcional)</label><input id="apiKey" class="inp" type="password" value="${esc(c.apiKey || '')}" placeholder="sk-ant-..." autocapitalize="off">
    <label>Modelo da Anthropic</label><input id="modelo" class="inp" value="${esc(c.modelo || 'claude-sonnet-5-5')}" autocapitalize="off">
    <p class="mut">As chaves ficam só neste aparelho. O plano gratuito da Groq tem limite de uso por minuto e por dia.</p></div>
  <div class="chips"><button class="btn pri" data-salvar="1">Salvar neste aparelho</button><button class="btn" data-sync="1">🔄 Sincronizar agora</button></div>
  <p id="msg" class="mut"></p><p id="sync" class="mut">${esc(S.statusSync.msg)}</p>
  <div class="box"><h3>Backup</h3><div class="chips"><button class="btn" data-exp="1">⬇️ Baixar progresso.json</button>
    <label class="btn" style="margin:0;color:var(--tx);font-size:1rem">⬆️ Importar<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>`;
}

app.onclick = async e => {
  const b = e.target.closest('button'), d = b && b.dataset;
  if (!d) return;
  const msg = t => { const m = $('#msg'); if (m) m.textContent = t; };
  if (d.mais || d.menos) {
    const m = d.mais || d.menos, v = S.minimo(m) + (d.mais ? 5 : -5);
    S.setMinimo(m, Math.max(5, v)); $('#min-' + m).textContent = S.minimo(m);
  } else if (d.salvar) {
    const v = id => ($('#' + id).value || '').trim();
    S.salvarCfg({ ghRepo: v('ghRepo'), ghBranch: v('ghBranch') || 'main', ghArquivo: v('ghArquivo') || 'progresso.json', ghToken: v('ghToken'), provedor: v('provedor'), groqKey: v('groqKey'), groqModelo: v('groqModelo') || 'llama-3.3-70b-versatile', apiKey: v('apiKey'), modelo: v('modelo') });
    msg('Salvo neste aparelho ✓');
  } else if (d.sync) {
    try { await S.sincronizar(); msg('Tudo certo ✓'); } catch (err) { msg(err.message); }
  } else if (d.exp) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S.estado, null, 1)], { type: 'application/json' }));
    a.download = 'progresso.json'; a.click();
  }
};
app.onchange = async e => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  try { S.importar(JSON.parse(await e.target.files[0].text())); $('#msg').textContent = 'Importado ✓'; }
  catch (err) { $('#msg').textContent = 'Arquivo inválido.'; }
};

S.aoStatus(s => { const el = $('#sync'); if (el) el.textContent = s.msg; });
S.aoSincronizar(() => { if (!location.hash || location.hash === '#/') ir(); });

function ir() {
  if (limpar) limpar(); limpar = null; S.pararEstudo();
  const rota = location.hash.slice(2) || 'home';
  window.scrollTo(0, 0);
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === rota));
  if (rotas[rota]) {
    const v = S.MODULOS[rota];
    tela.innerHTML = `<header class="faixa g-${rota}" style="--c:var(${v.cor})"><div class="faixa-txt"><h1>${v.nome}</h1><p class="lead">${SUB[rota]}</p></div><div class="faixa-art">${ARTE[rota]}</div></header>
      <div id="tempo" class="tempo"></div><main id="mod" style="--acc:var(${v.cor});--c:var(${v.cor})"></main>`;
    S.iniciarEstudo(rota); tempo(rota);
    limpar = rotas[rota].render($('#mod'));
  } else if (rota === 'ajustes') ajustes();
  else home();
}
addEventListener('hashchange', ir);
ir();
if (S.cfg().ghToken) S.sincronizar().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});