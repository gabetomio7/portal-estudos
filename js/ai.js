import { cfg } from './store.js';

// Provedor ativo: 'groq' (gratuito) ou 'anthropic'. Escolhido em Ajustes.
export const provedor = () => {
  const c = cfg();
  return c.provedor || (c.apiKey && !c.groqKey ? 'anthropic' : 'groq');
};
export const temIA = () => {
  const c = cfg();
  return provedor() === 'groq' ? !!c.groqKey : !!c.apiKey;
};

async function chamar(url, opcoes) {
  let r;
  try { r = await fetch(url, opcoes); }
  catch (e) { throw new Error('Não consegui falar com a IA. Verifique a internet e tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  return { r, j };
}

async function groq({ system, mensagens, max }) {
  const c = cfg();
  if (!c.groqKey) throw new Error('Adicione a chave da Groq em Ajustes.');
  const { r, j } = await chamar('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + c.groqKey },
    body: JSON.stringify({
      model: c.groqModelo || 'llama-3.3-70b-versatile',
      max_tokens: max,
      temperature: 0.5,
      messages: [{ role: 'system', content: system }, ...mensagens]
    })
  });
  if (r.status === 401) throw new Error('Chave da Groq inválida. Confira em Ajustes.');
  if (r.status === 429) throw new Error('Limite gratuito da Groq atingido. Espere um minuto e tente de novo (ou troque para o modelo llama-3.1-8b-instant em Ajustes).');
  if (!r.ok) throw new Error((j.error && j.error.message) || 'Erro ' + r.status);
  return (j.choices && j.choices[0] && j.choices[0].message.content) || '';
}

async function anthropic({ system, mensagens, max }) {
  const c = cfg();
  if (!c.apiKey) throw new Error('Adicione a chave da Anthropic em Ajustes.');
  const { r, j } = await chamar('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': c.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({ model: c.modelo || 'claude-sonnet-5-5', max_tokens: max, system, messages: mensagens })
  });
  if (!r.ok) throw new Error((j.error && j.error.message) || 'Erro ' + r.status);
  return j.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
}

// Mesma interface para qualquer provedor: perguntarIA({ system, mensagens, max })
export function perguntarIA({ system, mensagens, max = 1800 }) {
  return (provedor() === 'groq' ? groq : anthropic)({ system, mensagens, max });
}