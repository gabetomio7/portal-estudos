import { cfg } from './store.js';

export const temIA = () => !!cfg().apiKey;

// Chama a API da Anthropic direto do navegador, com a SUA chave (guardada só neste aparelho).
export async function perguntarIA({ system, mensagens, max = 1800 }) {
  const c = cfg();
  if (!c.apiKey) throw new Error('Adicione a chave da API em Ajustes.');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': c.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({ model: c.modelo || 'claude-sonnet-5-5', max_tokens: max, system, messages: mensagens })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || 'Erro ' + r.status);
  return j.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
}
