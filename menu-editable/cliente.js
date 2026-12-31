// Menú QR que ve el cliente del restaurante: carta, filtros y pedido por WhatsApp.
// La carta la cambia el dueño desde panel.html. Este archivo no se toca por cliente.
(() => {
const I = window.ICONOS;

const D = window.MenuDatos;
const $ = s => document.querySelector(s);
const cop = v => '$' + Number(v).toLocaleString('es-CO');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^(https:\/\/|fotos\/|data:image\/(jpeg|png|webp);base64,)/.test(u || '') ? u : '';

let C = {}, M = { categorias: [], filtros: [] }, all = {}, cart = {}, mode = 'llevar', filtro = '';

function ink(h) { const c = parseInt((h || '#F7B500').slice(1), 16), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }, L = .2126 * f(c >> 16 & 255) + .7152 * f(c >> 8 & 255) + .0722 * f(c & 255); return L > .25 ? '#1c1a17' : '#ffffff' }
const mins = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0) };
function abierto(now = new Date()) { const h = C.horario || {}; if (!h.abre || !h.cierra) return null; const n = now.getHours() * 60 + now.getMinutes(), a = mins(h.abre), z = mins(h.cierra); return a <= z ? n >= a && n < z : n >= a || n < z }

function cabecera() {
  const n = C.nombre || 'Menú', r = document.documentElement.style, lg = $('#lg');
  $('#nm').textContent = n; $('#sub').textContent = C.subtitulo || ''; document.title = n + ' · Menú';
  if (safeUrl(C.logo)) { const im = new Image(); im.src = C.logo; im.alt = 'Logo de ' + n; lg.replaceChildren(im) }
  else lg.textContent = n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  r.setProperty('--y', C.colorEncabezado || '#F7B500'); r.setProperty('--acc', C.colorDetalles || '#C8211B'); r.setProperty('--hink', ink(C.colorEncabezado));
  const o = abierto(), f = [];
  if (o !== null) f.push(`<span class="pill ${o ? 'open' : 'closed'}">${o ? 'Abierto ahora' : 'Cerrado ahora'}</span>`);
  if (C.horario && C.horario.texto) f.push(`<span class="pill lt">${esc(C.horario.texto)}</span>`);
  if (/^https:\/\//.test(C.comoLlegar || '')) f.push(`<a class="pill lt" href="${esc(C.comoLlegar)}" target="_blank" rel="noopener">Cómo llegar</a>`);
  if (/^https:\/\//.test(C.resenasGoogle || '')) f.push(`<a class="pill lt" href="${esc(C.resenasGoogle)}" target="_blank" rel="noopener">Ver reseñas en Google</a>`);
  $('#facts').innerHTML = f.join('');
  document.body.classList.toggle('ver', C.plan === 'ver');
  $('#ft').textContent = C.plan === 'ver' ? 'Escanea, mira el menú y pide al mesero o en la caja.' : 'Arma tu pedido aquí y llega por WhatsApp al negocio.';
  $('#np').textContent = C.notaPrecios || 'Los precios de este menú son los mismos de la carta impresa.';
  $('#demoBar').hidden = !C.demo;
  resenas();
}
// Reseñas: Google no deja publicar reseñas desde otra página. El botón abre la ventana
// "Escribir reseña" del negocio en Google Maps con su Place ID, y la reseña queda en su perfil.
const placeId = () => String(C.placeIdGoogle || '').trim().replace(/[^A-Za-z0-9_-]/g, '');
function resenas() {
  const id = placeId(), enl = String(C.enlaceResenaGoogle || '').trim();
  const url = /^https:\/\/(g\.page\/r\/|search\.google\.com\/local\/writereview)/.test(enl) ? enl : id ? 'https://search.google.com/local/writereview?placeid=' + id : '';
  const ver = !!url || !!C.demo;
  $('#resena').hidden = !ver;
  $('#rsPed').hidden = !ver;
  [$('#rsB'), $('#rsPedA')].forEach(a => {
    if (url) { a.href = url; a.onclick = null }
    else { a.href = '#'; a.onclick = e => { e.preventDefault(); $('#rsDemo').classList.add('show') } }
  });
}

function ctl(id) {
  if (!all[id].ok) return '';
  const n = cart[id] || 0;
  return n ? `<div class="qty"><button data-d="${esc(id)}" aria-label="Quitar uno">−</button><b>${n}</b><button data-a="${esc(id)}" aria-label="Agregar uno">+</button></div>`
           : `<button class="add" data-a="${esc(id)}" aria-label="Agregar ${esc(all[id].n)}">+</button>`;
}
function foto(p) {
  if (String(p.foto || '').startsWith('icono:')) return I[p.foto.slice(6)] || I.burger;
  const u = safeUrl(p.foto); return u ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async">` : I.burger;
}
const filtrosVisibles = () => (M.filtros || []).filter(f => f.activo !== false && D.cuantos(f, M) > 0);

function chips() {
  const fs = filtrosVisibles();
  $('#fil').hidden = !fs.length;
  if (filtro && !fs.some(f => f.id === filtro)) filtro = '';
  $('#chips').innerHTML = `<span class="lab">Filtrar:</span>` + fs.map(f => `<button class="chip" data-f="${esc(f.id)}" aria-pressed="${f.id === filtro}">${f.emoji ? `<span aria-hidden="true">${esc(f.emoji)}</span>` : ''}${esc(f.nombre)}</button>`).join('');
}
function dibujar() {
  const fs = filtrosVisibles(), nom = Object.fromEntries(fs.map(f => [f.id, f]));
  let total = 0;
  const secs = M.categorias.map(c => {
    const ps = (c.platos || []).filter(p => !filtro || all[p.id].t.includes(filtro));
    total += ps.length;
    if (!ps.length) return '';
    return `<section id="${esc(c.id)}" class="${c.destacada ? 'xmas' : ''}"><h2>${esc(c.nombre)}</h2>${c.nota ? `<p>${esc(c.nota)}</p>` : ''}${ps.map(p => {
      const t = all[p.id].t.filter(id => nom[id]).map(id => `<span>${esc(nom[id].nombre)}</span>`).join('');
      return `<div class="item${p.disponible === false ? ' off' : ''}"><div class="pic">${foto(p)}</div><div><h3>${esc(p.nombre)}</h3>${p.descripcion ? `<div class="d">${esc(p.descripcion)}</div>` : ''}<div class="pr">${cop(p.precio)}</div>${t ? `<div class="tags">${t}</div>` : ''}</div><div id="c-${esc(p.id)}">${ctl(p.id)}</div></div>`;
    }).join('')}</section>`;
  });
  const vis = M.categorias.filter((c, i) => secs[i]);
  $('#cats').innerHTML = vis.map(c => `<a href="#${esc(c.id)}" data-c="${esc(c.id)}">${esc(c.nombre)}</a>`).join('');
  $('#menu').innerHTML = secs.join('') || `<p class="vacio">No hay platos con ese filtro.</p>`;
  $('#res').hidden = !filtro;
  if (filtro) { const f = nom[filtro]; $('#rest').textContent = `${total} ${total === 1 ? 'plato' : 'platos'}: ${f ? f.nombre : ''}` }
  const io = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) document.querySelectorAll('nav a').forEach(a => { const on = a.dataset.c === en.target.id; a.classList.toggle('on', on); if (on) a.scrollIntoView({ inline: 'center', block: 'nearest' }) }) }), { rootMargin: '-130px 0px -65% 0px' });
  if (io) document.querySelectorAll('main section').forEach(s => io.observe(s));
}
function elegir(id) {
  filtro = filtro === id ? '' : id;
  chips(); dibujar();
  const m = $('#menu'); if (m.getBoundingClientRect().top < 0) window.scrollTo({ top: m.offsetTop - 130, behavior: 'smooth' });
}

const total = () => Object.entries(cart).reduce((a, [k, n]) => a + all[k].v * n, 0);
function upd(id) {
  if (id) { const e = document.getElementById('c-' + id); if (e) e.innerHTML = ctl(id) }
  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  $('#bar').classList.toggle('show', n > 0 && C.plan !== 'ver'); $('#bn').textContent = `Ver pedido (${n})`; $('#bt').textContent = cop(total());
  if ($('#sh').classList.contains('show')) hoja();
}
function msg() {
  const L = Object.entries(cart).map(([k, n]) => `${n} x ${all[k].n} (${cop(all[k].v * n)})`), dt = $('#dt').value.trim();
  const lab = { llevar: 'Para llevar', domicilio: 'Domicilio' }[mode];
  const extra = dt ? (mode === 'domicilio' ? ' · ' + dt : ' · Pasa a las ' + dt) : '';
  return `Hola ${C.nombre || ''}, quiero pedir:\n${L.join('\n')}\nTotal: ${cop(total())}\nNombre: ${$('#cn').value.trim() || '-'}\n${lab}${extra}${$('#nt').value.trim() ? '\nNota: ' + $('#nt').value.trim() : ''}`;
}
function enlace() {
  const w = String(C.whatsapp || '').replace(/\D/g, '');
  $('#send').href = 'https://wa.me/' + w + '?text=' + encodeURIComponent(msg());
  $('#snote').textContent = w ? 'Se abre WhatsApp con el pedido listo para enviar.' : 'En este ejemplo no hay número del negocio: WhatsApp te deja elegir a quién enviarlo.';
}
function hoja() {
  $('#lines').innerHTML = Object.entries(cart).map(([k, n]) => `<div class="row"><span>${n} × ${esc(all[k].n)}</span><span>${cop(all[k].v * n)}</span></div>`).join('') + `<div class="row tot"><span>Total</span><span>${cop(total())}</span></div>`;
  enlace();
}
function modo(m) {
  mode = m; [...$('#mode').children].forEach(x => x.setAttribute('aria-pressed', x.dataset.m === m));
  $('#dtl').textContent = { llevar: 'Hora en que pasas (opcional)', domicilio: 'Dirección y barrio' }[m];
  $('#dt').value = ''; enlace();
}

document.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'), d = e.target.closest('[data-d]'), f = e.target.closest('[data-f]');
  if (f) { elegir(f.dataset.f); return }
  if (a) { cart[a.dataset.a] = (cart[a.dataset.a] || 0) + 1; upd(a.dataset.a) }
  if (d) { const k = d.dataset.d; cart[k]--; if (!cart[k]) delete cart[k]; upd(k) }
  if (e.target.closest('[data-close]') || e.target.classList.contains('sheet')) e.target.closest('.sheet').classList.remove('show');
});
$('#resx').onclick = () => elegir(filtro);
$('#openc').onclick = () => { hoja(); $('#sh').classList.add('show'); $('#cn').focus() };
$('#mode').onclick = e => { const b = e.target.closest('button'); if (b) modo(b.dataset.m) };
['#cn', '#dt', '#nt'].forEach(s => $(s).addEventListener('input', enlace));
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.sheet.show').forEach(s => s.classList.remove('show')) });

async function iniciar() {
  try {
    C = await D.leerConfig();
    M = await D.leer(C);
    all = {};
    M.categorias.forEach(cat => (cat.platos || []).forEach(p => {
      all[p.id] = { n: p.nombre, v: p.precio, ok: p.disponible !== false, t: D.etiquetas(p, cat, M.filtros) };
    }));
    cabecera(); chips(); dibujar(); modo('llevar'); upd();
  } catch (err) {
    $('#menu').innerHTML = '<div class="err"><p>No se pudo cargar el menú. Revisa tu conexión y vuelve a intentar.</p><button onclick="location.reload()">Volver a intentar</button></div>';
  }
}
window.__menu = { msg, all: () => all, cart: () => cart, filtro: () => filtro, elegir };
iniciar();
})();
