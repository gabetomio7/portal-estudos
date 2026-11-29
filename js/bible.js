import { estado, salvar } from './store.js';
import { perguntarIA, temIA } from './ai.js';
import { esc, md } from './ui.js';

const SYS = 'Você é um professor de estudo bíblico cristão. Responda em português do Brasil. Seja fiel ao texto: cite referências (livro capítulo:versículo) em vez de transcrever longos trechos, diferencie o que o texto diz do que é interpretação e, quando houver visões diferentes entre tradições cristãs, mencione-as com respeito. Estruture em Markdown com estas seções: ## Contexto, ## Texto-chave, ## Desenvolvimento, ## Aplicação, ## Para refletir (3 a 5 perguntas), ## Para aprofundar (passagens relacionadas). Seja profundo e claro (cerca de 600 a 900 palavras). Em perguntas de aprofundamento, responda direto ao que foi pedido.';
const SUG = ['Contexto histórico', 'Mais aplicações práticas', 'Passagens relacionadas', 'Visões diferentes'];
const SUG_TXT = ['Aprofunde o contexto histórico e cultural.', 'Dê mais aplicações práticas para o dia a dia.', 'Mostre outras passagens relacionadas e como se conectam.', 'Explique se há visões diferentes sobre esse tema entre as tradições cristãs.'];

export function render(el) {
  const B = () => estado.biblia;
  let cur = null, carregando = false, erro = '';

  function inicio() {
    const h = B().estudos;
    el.innerHTML = `<div class="box"><h3>Sobre o que vamos estudar hoje?</h3>
      <p class="mut">Escreva um tema (perdão, fé, oração…) ou um personagem (Davi, Ester, Paulo…).</p>
      <input id="tema" class="inp" maxlength="80" placeholder="Tema ou personagem">
      <div class="chips"><button class="btn pri" data-novo="tema">📚 Estudar o tema</button><button class="btn" data-novo="pers">🧑 Estudar o personagem</button></div>
      ${temIA() ? '' : '<p class="mut">Sem chave de IA, mostro um roteiro para você estudar sozinho. Para estudos completos, adicione a chave em Ajustes.</p>'}
      <div id="roteiro"></div></div>
      ${h.length ? `<div class="box"><h3>Estudos anteriores</h3>${h.map(s => `<button class="opc" style="width:100%;margin:4px 0;text-align:left" data-abrir="${s.id}">${s.tipo === 'pers' ? '🧑' : '📚'} ${esc(s.tema)} <span class="mut">· ${new Date(s.id).toLocaleDateString('pt-BR')}</span></button>`).join('')}</div>` : ''}`;
  }

  function estudo() {
    const msgs = cur.msgs, ultimaUser = msgs[msgs.length - 1].role === 'user';
    el.innerHTML = `<div class="box"><h3>${cur.tipo === 'pers' ? '🧑' : '📚'} ${esc(cur.tema)}</h3>
      ${msgs.map((m, i) => m.role === 'assistant' ? `<div class="md">${md(m.content)}</div>` : (i === 0 ? '' : `<div class="user">${esc(m.content)}</div>`)).join('')}
      ${carregando ? '<p class="mut">⏳ Preparando o estudo…</p>' : ''}
      ${erro ? `<p class="fb bad">${esc(erro)}</p>` : ''}</div>
      ${carregando ? '' : `<div class="box"><h3>Aprofundar</h3>
        <div class="chips">${SUG.map((s, i) => `<button class="chip" data-sug="${i}">${s}</button>`).join('')}</div>
        <input id="perg" class="inp" placeholder="Pergunte algo sobre este estudo">
        <div class="chips">${ultimaUser ? '<button class="btn pri" data-retry="1">Tentar de novo</button>' : '<button class="btn pri" data-enviar="1">Perguntar</button>'}
        <button class="btn ghost" data-inicio="1">‹ Novo estudo</button></div></div>`}`;
  }

  async function pedir() {
    carregando = true; erro = ''; estudo();
    try {
      const r = await perguntarIA({ system: SYS, mensagens: cur.msgs, max: 2200 });
      cur.msgs.push({ role: 'assistant', content: r });
      B().estudos = [cur, ...B().estudos.filter(s => s.id !== cur.id)].slice(0, 20);
      salvar();
    } catch (e) { erro = e.message; }
    carregando = false; estudo();
  }

  function novo(tipo) {
    const t = el.querySelector('#tema').value.trim(); if (!t) return;
    if (!temIA()) {
      el.querySelector('#roteiro').innerHTML = `<div class="fb"><b>Roteiro para "${esc(t)}"</b><ol>
        <li>${tipo === 'pers' ? 'Procure onde o personagem aparece (índice ou concordância da sua Bíblia) e leia as passagens principais.' : 'Procure 2 ou 3 passagens sobre o tema (concordância ou referências cruzadas) e leia com calma.'}</li>
        <li><b>Observação:</b> o que o texto diz? Quem, onde, quando, o quê.</li>
        <li><b>Interpretação:</b> o que significava para os primeiros leitores? O que revela sobre Deus?</li>
        <li><b>Aplicação:</b> o que muda na minha vida esta semana?</li>
        <li>Escreva uma oração curta com o que aprendeu.</li></ol></div>`;
      return;
    }
    cur = { id: Date.now(), tema: t, tipo, msgs: [{ role: 'user', content: `Faça um estudo bíblico aprofundado sobre ${tipo === 'pers' ? 'o personagem' : 'o tema'}: ${t}.` }] };
    pedir();
  }

  function perguntar(txt) {
    if (!txt) return;
    cur.msgs.push({ role: 'user', content: txt }); pedir();
  }

  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.novo) novo(d.novo);
    else if (d.abrir) { cur = B().estudos.find(s => String(s.id) === d.abrir); erro = ''; carregando = false; estudo(); }
    else if (d.sug !== undefined) perguntar(SUG_TXT[+d.sug]);
    else if (d.enviar) perguntar((el.querySelector('#perg').value || '').trim());
    else if (d.retry) pedir();
    else if (d.inicio) { cur = null; inicio(); }
  };
  el.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'tema') novo('tema'); };

  inicio();
  return () => { el.onclick = null; el.onkeydown = null; };
}
