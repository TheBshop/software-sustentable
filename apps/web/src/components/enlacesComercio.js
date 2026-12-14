// Botones para ver los productos de un comercio: Instagram, web y WhatsApp. Solo arma enlaces http(s) y wa.me.
const waNumero = (n) => { const d = String(n).replace(/\D/g, '').replace(/^0/, ''); return d.startsWith('54') ? d : `549${d}`; };

function url(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  const conProtocolo = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try { const u = new URL(conProtocolo); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
}

export function enlacesComercio(c) {
  const out = [];
  if (c.instagram) {
    const ig = String(c.instagram).trim();
    const href = /instagram\.com/i.test(ig) ? url(ig) : `https://instagram.com/${encodeURIComponent(ig.replace(/^@/, ''))}`;
    if (href) out.push({ id: 'instagram', label: 'Instagram', href });
  }
  const web = url(c.web);
  if (web) out.push({ id: 'web', label: 'Web', href: web });
  if (c.whatsappClientes && String(c.whatsappClientes).replace(/\D/g, '').length >= 6) {
    out.push({ id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/${waNumero(c.whatsappClientes)}?text=${encodeURIComponent(`Hola! Te escribo desde Gestión RSU por el beneficio de ${c.nombre}.`)}` });
  }
  return out;
}
