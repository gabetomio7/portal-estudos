export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const fmt = seg => Math.floor(seg / 60) + ':' + String(Math.floor(seg % 60)).padStart(2, '0');

// Markdown simples: títulos (#), negrito, itálico e listas.
export function md(t) {
  const inl = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  let out = '', lista = false;
  for (const l of esc(t).split('\n')) {
    const m = l.match(/^\s*[-*]\s+(.*)/);
    if (m) { if (!lista) { out += '<ul>'; lista = true; } out += '<li>' + inl(m[1]) + '</li>'; continue; }
    if (lista) { out += '</ul>'; lista = false; }
    const h = l.match(/^#{1,4}\s+(.*)/);
    if (h) out += '<h3>' + inl(h[1]) + '</h3>';
    else if (l.trim()) out += '<p>' + inl(l) + '</p>';
  }
  return out + (lista ? '</ul>' : '');
}
