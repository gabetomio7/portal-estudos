import * as S from './store.js';
import * as musica from './music.js';
import * as ingles from './english.js';
import * as biblia from './bible.js';
import { fmt, esc } from './ui.js';

const rotas = { musica, ingles, biblia };
const app = document.getElementById('app');
const $ = s => document.querySelector(s);
let limpar = null;

function home() {
  const hj = S.dia(), o = S.estado.dias[S.ontem()], seq = S.sequencia();
  const dataTxt = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const ont = o ? Object.entries(S.MODULOS).map(([m, v]) => v.icone + (o[m] && o[m].feito ? '✅' : '❌')).join(' ') : 'sem registro';
  app.innerHTML = `
  <header class="topo"><div><h1>Portal de Estudos</h1><p class="mut cap">${dataTxt}</p></div>
    <a class="btn ghost" href="#/ajustes" aria-label="Ajustes">⚙️</a></header>
  <div class="chips"><span class="chip">🔥 ${seq} dia${seq === 1 ? '' : 's'} seguido${seq === 1 ? '' : 's'}</span><span class="chip">Ontem: ${ont}</span></div>
  <section class="cards">${Object.entries(S.MODULOS).map(([m, v]) => {
    const x = hj[m], min = S.minimo(m), p = Math.min(100, Math.round(100 * x.seg / (min * 60)));
    return `<a class="card" href="#/${m}" style="--c:var(${v.cor})"><div class="ico">${v.icone}</div><h2>${v.nome}</h2>
      <div class="barra"><i style="width:${p}%"></i></div><p>${fmt(x.seg)} / ${min} min</p>
      <p class="st ${x.feito ? 'ok' : 'nao'}">${x.feito ? '✓ Feito' : 'Não feito'}</p></a>`;
  }).join('')}</section>
  <p class="mut" id="sync">${esc(S.statusSync.msg)}</p>`;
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
  app.innerHTML = `
  <header class="topo"><a class="btn ghost" href="#/">‹ Início</a><h1>⚙️ Ajustes</h1></header>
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
    <label>Chave da API da Anthropic</label><input id="apiKey" class="inp" type="password" value="${esc(c.apiKey || '')}" placeholder="sk-ant-..." autocapitalize="off">
    <label>Modelo</label><input id="modelo" class="inp" value="${esc(c.modelo || 'claude-sonnet-5-5')}" autocapitalize="off">
    <p class="mut">Opcional. Fica só neste aparelho. A IA é cobrada por uso: defina um limite de gasto no console da Anthropic.</p></div>
  <div class="chips"><button class="btn pri" data-salvar="1">Salvar neste aparelho</button><button class="btn" data-sync="1">🔄 Sincronizar agora</button></div>
  <p id="msg" class="mut"></p><p id="sync" class="mut">${esc(S.statusSync.msg)}</p>
  <div class="box"><h3>Backup</h3><div class="chips"><button class="btn" data-exp="1">⬇️ Baixar progresso.json</button>
    <label class="btn" style="margin:0">⬆️ Importar<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>`;
}

app.onclick = async e => {
  const d = e.target.closest('button') && e.target.closest('button').dataset;
  if (!d) return;
  const msg = t => { const m = $('#msg'); if (m) m.textContent = t; };
  if (d.mais || d.menos) {
    const m = d.mais || d.menos, v = S.minimo(m) + (d.mais ? 5 : -5);
    S.setMinimo(m, Math.max(5, v)); $('#min-' + m).textContent = S.minimo(m);
  } else if (d.salvar) {
    const v = id => ($('#' + id).value || '').trim();
    S.salvarCfg({ ghRepo: v('ghRepo'), ghBranch: v('ghBranch') || 'main', ghArquivo: v('ghArquivo') || 'progresso.json', ghToken: v('ghToken'), apiKey: v('apiKey'), modelo: v('modelo') });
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
  if (rotas[rota]) {
    const v = S.MODULOS[rota];
    app.innerHTML = `<header class="topo"><a class="btn ghost" href="#/">‹ Início</a><h1>${v.icone} ${v.nome}</h1></header>
      <div id="tempo" class="tempo" style="--c:var(${v.cor})"></div><main id="mod" style="--acc:var(${v.cor});--c:var(${v.cor})"></main>`;
    S.iniciarEstudo(rota); tempo(rota);
    limpar = rotas[rota].render($('#mod'));
  } else if (rota === 'ajustes') ajustes();
  else home();
}
addEventListener('hashchange', ir);
ir();
if (S.cfg().ghToken) S.sincronizar().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
