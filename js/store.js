const KEY = 'portal-estudos:dados:v1', CFG = 'portal-estudos:cfg:v1';

export const MODULOS = {
  musica: { nome: 'Música', icone: '🎵', cor: '--mus' },
  ingles: { nome: 'Inglês', icone: '🇬🇧', cor: '--ing' },
  biblia: { nome: 'Bíblia', icone: '📖', cor: '--bib' }
};

export const dataStr = (d = new Date()) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const ontem = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dataStr(d); };

// ---------- Estado (é este objeto que vai para o progresso.json) ----------
const padrao = () => ({
  versao: 1, atualizadoEm: 0,
  config: { minimos: { musica: 10, ingles: 10, biblia: 10 } },
  dias: {},
  musica: { nivel: 1, stats: {} },
  ingles: { nivel: null, stats: {}, extras: [], historico: [], vistas: [] },
  biblia: { estudos: [] }
});
const completar = (o = {}) => {
  const p = padrao();
  return {
    ...p, ...o,
    config: { ...p.config, ...o.config, minimos: { ...p.config.minimos, ...(o.config && o.config.minimos) } },
    dias: o.dias || {},
    musica: { ...p.musica, ...o.musica },
    ingles: { ...p.ingles, ...o.ingles },
    biblia: { ...p.biblia, ...o.biblia }
  };
};
const ler = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };

export const estado = completar(ler());

const salvarLocal = () => { estado.atualizadoEm = Date.now(); localStorage.setItem(KEY, JSON.stringify(estado)); };
export function salvar() { salvarLocal(); agendarSync(); }
export function importar(obj) { Object.assign(estado, completar(obj)); salvar(); }

// ---------- Configurações do aparelho (token, chave de IA): NÃO vão para o JSON ----------
export const cfg = () => { try { return JSON.parse(localStorage.getItem(CFG) || '{}'); } catch (e) { return {}; } };
export const salvarCfg = c => localStorage.setItem(CFG, JSON.stringify({ ...cfg(), ...c }));

// ---------- Dias, metas e sequência ----------
export function dia(d = dataStr()) {
  const x = estado.dias[d] = estado.dias[d] || {};
  for (const m of Object.keys(MODULOS)) x[m] = x[m] || { seg: 0, feito: false };
  return x;
}
export const minimo = m => estado.config.minimos[m];
export function setMinimo(m, v) {
  estado.config.minimos[m] = Math.max(1, Math.min(240, v));
  const x = dia()[m]; x.feito = x.feito || x.seg >= minimo(m) * 60;
  salvar();
}
export function sequencia() {
  let n = 0; const d = new Date();
  const ok = s => { const x = estado.dias[s]; return x && Object.keys(MODULOS).every(m => x[m] && x[m].feito); };
  if (!ok(dataStr(d))) d.setDate(d.getDate() - 1);
  while (ok(dataStr(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- Cronômetro: conta só com o módulo aberto, a tela visível e interação recente ----------
let ativo = null, ult = 0, ultToque = 0, cont = 0, cbTick = () => {};
export const aoTick = f => { cbTick = f; };
['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev =>
  addEventListener(ev, () => { ultToque = Date.now(); }, { passive: true, capture: true }));

export function iniciarEstudo(m) { pararEstudo(); ativo = m; ult = ultToque = Date.now(); }
export function pararEstudo() { if (ativo) { ativo = null; salvar(); } }

setInterval(() => {
  if (!ativo) return;
  const a = Date.now(), d = (a - ult) / 1000; ult = a;
  if (document.visibilityState !== 'visible' || a - ultToque > 120000) return;
  const x = dia()[ativo], antes = x.feito;
  x.seg += Math.min(d, 5);
  x.feito = x.feito || x.seg >= minimo(ativo) * 60;
  cbTick(ativo);
  if (x.feito && !antes) salvar(); else if (++cont % 15 === 0) salvarLocal();
}, 1000);

// ---------- Sincronização com o GitHub (arquivo JSON num repositório privado) ----------
export const statusSync = { msg: '', ok: true };
let cbStatus = () => {}, cbSync = () => {}, timer = null, syncando = false;
export const aoStatus = f => { cbStatus = f; };
export const aoSincronizar = f => { cbSync = f; };
const setStatus = (msg, ok = true) => { statusSync.msg = msg; statusSync.ok = ok; cbStatus(statusSync); };
const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const b64 = s => { let bin = ''; new TextEncoder().encode(s).forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin); };
const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
const norm = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);

async function gh(metodo, corpo) {
  const c = cfg();
  if (!c.ghToken || !c.ghRepo) throw new Error('GitHub não configurado (Ajustes).');
  const url = `https://api.github.com/repos/${c.ghRepo}/contents/${c.ghArquivo || 'progresso.json'}` +
    (metodo === 'GET' ? `?ref=${c.ghBranch || 'main'}&t=${Date.now()}` : '');
  const headers = { Authorization: 'Bearer ' + c.ghToken, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (corpo) headers['Content-Type'] = 'application/json';
  const r = await fetch(url, { method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined, cache: 'no-store' });
  if (r.status === 404 && metodo === 'GET') return null;
  if (!r.ok) throw new Error('GitHub ' + r.status + ': ' + ((await r.json().catch(() => ({}))).message || 'erro'));
  return r.json();
}

// Junta remoto e local: vale o mais recente, mas dias e estudos nunca se perdem (vence o maior tempo).
function mesclar(r, l) {
  const rNovo = (r.atualizadoEm || 0) > (l.atualizadoEm || 0);
  const base = structuredClone(rNovo ? r : l), outro = rNovo ? l : r;
  for (const [d, mods] of Object.entries(outro.dias || {})) {
    base.dias[d] = base.dias[d] || {};
    for (const [m, v] of Object.entries(mods)) {
      const x = base.dias[d][m] || { seg: 0, feito: false };
      base.dias[d][m] = { seg: Math.max(x.seg || 0, v.seg || 0), feito: !!(x.feito || v.feito) };
    }
  }
  const uniao = (a = [], b = []) => { const m = new Map(); [...b, ...a].forEach(e => m.set(e.id, e)); return [...m.values()]; };
  base.biblia.estudos = uniao(base.biblia.estudos, outro.biblia && outro.biblia.estudos).sort((a, b) => b.id - a.id).slice(0, 20);
  base.ingles.extras = uniao(base.ingles.extras, outro.ingles && outro.ingles.extras).slice(-60);
  return base;
}

async function tentar() {
  const f = await gh('GET');
  let sha;
  if (f) {
    sha = f.sha;
    const remoto = completar(JSON.parse(deb64(f.content)));
    const unido = completar(mesclar(remoto, estado));
    const igual = norm(unido) === norm(remoto);
    Object.assign(estado, unido);
    localStorage.setItem(KEY, JSON.stringify(estado));
    if (igual) return;
  }
  const corpo = { message: 'progresso ' + new Date().toISOString(), content: b64(JSON.stringify(estado, null, 1)), branch: cfg().ghBranch || 'main' };
  if (sha) corpo.sha = sha;
  await gh('PUT', corpo);
}

export async function sincronizar() {
  if (syncando) return;
  syncando = true; setStatus('Sincronizando…');
  try {
    try { await tentar(); }
    catch (e) { if (/ 409| 422/.test(e.message)) await tentar(); else throw e; }
    setStatus('Sincronizado às ' + hora()); cbSync();
  } catch (e) { setStatus('Erro: ' + e.message, false); throw e; }
  finally { syncando = false; }
}

function agendarSync() {
  if (!cfg().ghToken) return;
  clearTimeout(timer);
  timer = setTimeout(() => sincronizar().catch(() => {}), 4000);
}

document.addEventListener('visibilitychange', () => {
  salvarLocal();
  if (cfg().ghToken) sincronizar().catch(() => {});
});
