// Panel del dueño: cambiar precios, editar, quitar o agregar platos, marcar agotados y manejar los filtros.
(() => {
const D = window.MenuDatos, I = window.ICONOS;
const $ = s => document.querySelector(s);
const cop = v => '$' + Number(v || 0).toLocaleString('es-CO');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeFoto = u => /^(https:\/\/|fotos\/|data:image\/(jpeg|png|webp);base64,)/.test(u || '') ? u : '';
const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const SES = 'akthlon-panel-pin:' + location.pathname;

let C = {}, M = null, pin = '', sucio = false, editP = null, editF = null, onSi = null;

function th(foto) {
  if (String(foto || '').startsWith('icono:')) return I[foto.slice(6)] || I.burger;
  const u = safeFoto(foto); return u ? `<img src="${esc(u)}" alt="">` : I.burger;
}
function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 3200) }
function marcar() { sucio = true; $('#bar').classList.add('show'); $('#barT').textContent = 'Tienes cambios sin guardar' }
const abrir = id => $(id).classList.add('show');
const cerrar = el => el.classList.remove('show');
const buscarPlato = id => { for (const c of M.categorias) { const p = c.platos.find(x => x.id === id); if (p) return { c, p } } return null };

// ---------- Platos ----------
function pintarPlatos() {
  const q = D.norm($('#q').value);
  const html = M.categorias.map(c => {
    const ps = c.platos.filter(p => !q || D.norm(p.nombre + ' ' + p.descripcion).includes(q));
    if (q && !ps.length) return '';
    return `<div class="cat"><h2>${esc(c.nombre)}<button data-nuevo="${esc(c.id)}">+ Agregar aquí</button></h2>${ps.map(p => `
      <div class="plato${p.disponible ? '' : ' off'}">
        <div class="th">${th(p.foto)}</div>
        <div><h3>${esc(p.nombre)}</h3><div class="meta"><button class="precio" data-precio="${esc(p.id)}" aria-label="Cambiar precio de ${esc(p.nombre)}">${cop(p.precio)}</button>${p.disponible ? '' : '<span class="agot">Agotado</span>'}</div></div>
        <div class="acts"><button class="sw" role="switch" aria-checked="${p.disponible}" data-ok="${esc(p.id)}" aria-label="¿Hay ${esc(p.nombre)} hoy?"><span>${p.disponible ? 'Hay' : 'No hay'}</span><i></i></button><button class="ed" data-ed="${esc(p.id)}">Editar</button></div>
      </div>`).join('') || '<p class="sm">Sin platos todavía.</p>'}</div>`;
  }).join('');
  $('#lista').innerHTML = html || '<p class="vacio">No encontré platos con ese nombre.</p>';
}

function opcionesCat(sel) {
  $('#pC').innerHTML = M.categorias.map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('') + '<option value="__nueva">+ Nueva categoría…</option>';
  $('#pCN').hidden = true;
}
function pintarIconos(foto) {
  $('#pIc').innerHTML = Object.keys(I).map(k => `<button type="button" data-ic="${k}" aria-label="Dibujo ${k}" aria-pressed="${foto === 'icono:' + k}">${I[k]}</button>`).join('');
}
function pintarFoto() {
  $('#pFv').innerHTML = th(editP.foto);
  $('#pFm').textContent = String(editP.foto).startsWith('icono:') ? 'Usando un dibujo.' : 'Foto cargada.';
  pintarIconos(editP.foto);
}
function pintarTagsPlato() {
  const cat = M.categorias.find(c => c.id === $('#pC').value) || M.categorias[0];
  const borr = { ...editP, nombre: $('#pN').value, descripcion: $('#pD').value };
  const fs = M.filtros.filter(f => f.activo !== false);
  const t = D.etiquetas(borr, cat, fs);
  $('#pTags').innerHTML = fs.map(f => `<button type="button" class="chip" data-tag="${esc(f.id)}" aria-pressed="${t.includes(f.id)}">${f.emoji ? esc(f.emoji) + ' ' : ''}${esc(f.nombre)}${D.auto(f, borr, cat) && !(editP.menos || []).includes(f.id) ? ' <em>auto</em>' : ''}</button>`).join('') || '<p class="sm">Todavía no hay filtros.</p>';
}
function ponerOk(v) { editP.disponible = v; $('#pOk').setAttribute('aria-checked', v); $('#pOkT').textContent = v ? 'Sí hay' : 'Agotado' }

function abrirPlato(id, catId, foco) {
  const f = id && buscarPlato(id);
  editP = f ? JSON.parse(JSON.stringify(f.p)) : { id: nid('p'), nombre: '', descripcion: '', precio: 0, foto: 'icono:burger', disponible: true, mas: [], menos: [] };
  editP._nuevo = !f; editP._cat = f ? f.c.id : (catId || (M.categorias[0] && M.categorias[0].id));
  $('#shPT').textContent = f ? 'Editar plato' : 'Nuevo plato';
  $('#pN').value = editP.nombre; $('#pD').value = editP.descripcion;
  $('#pV').value = editP.precio ? Number(editP.precio).toLocaleString('es-CO') : '';
  opcionesCat(editP._cat); ponerOk(editP.disponible); pintarFoto(); pintarTagsPlato();
  $('#pDel').hidden = !f; $('#pFi').value = '';
  abrir('#shP');
  setTimeout(() => (foco === 'precio' ? $('#pV') : $('#pN')).focus(), 50);
}
function precioDe(t) { return Math.round(Number(String(t).replace(/[^\d]/g, '')) || 0) }

$('#pV').addEventListener('input', e => { const n = precioDe(e.target.value); e.target.value = n ? n.toLocaleString('es-CO') : '' });
['#pN', '#pD'].forEach(s => $(s).addEventListener('input', pintarTagsPlato));
$('#pC').onchange = () => { $('#pCN').hidden = $('#pC').value !== '__nueva'; if (!$('#pCN').hidden) $('#pCNi').focus(); pintarTagsPlato() };
$('#pOk').onclick = () => ponerOk(!editP.disponible);
$('#pIc').onclick = e => { const b = e.target.closest('[data-ic]'); if (!b) return; editP.foto = 'icono:' + b.dataset.ic; pintarFoto() };
$('#pTags').onclick = e => {
  const b = e.target.closest('[data-tag]'); if (!b) return;
  const id = b.dataset.tag, f = M.filtros.find(x => x.id === id), cat = M.categorias.find(c => c.id === $('#pC').value) || M.categorias[0];
  const borr = { ...editP, nombre: $('#pN').value, descripcion: $('#pD').value };
  const esAuto = D.auto(f, borr, cat), on = b.getAttribute('aria-pressed') === 'true';
  editP.mas = (editP.mas || []).filter(x => x !== id); editP.menos = (editP.menos || []).filter(x => x !== id);
  if (on && esAuto) editP.menos.push(id);
  if (!on && !esAuto) editP.mas.push(id);
  pintarTagsPlato();
};
// Foto: se achica en el celular para que el menú cargue rápido.
$('#pFi').onchange = e => {
  const file = e.target.files[0]; if (!file) return;
  $('#pFm').textContent = 'Preparando la foto…';
  const fr = new FileReader();
  fr.onload = () => { const im = new Image(); im.onload = () => {
    let lado = 360, q = .78, url = '';
    do { const k = Math.min(1, lado / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); url = c.toDataURL('image/jpeg', q); lado -= 40; q -= .06 }
    while (url.length > 44000 && lado > 160);
    editP.foto = url; pintarFoto();
  }; im.onerror = () => { $('#pFm').textContent = 'No pude leer esa imagen. Prueba con otra.' }; im.src = fr.result };
  fr.readAsDataURL(file);
};
$('#fP').onsubmit = e => {
  e.preventDefault();
  const nombre = $('#pN').value.trim(), precio = precioDe($('#pV').value);
  if (!nombre) { $('#pN').focus(); return }
  if (!precio) { $('#pV').focus(); toast('Escribe el precio del plato.'); return }
  let catId = $('#pC').value;
  if (catId === '__nueva') {
    const n = $('#pCNi').value.trim(); if (!n) { $('#pCNi').focus(); return }
    catId = nid('c'); M.categorias.push({ id: catId, nombre: n, nota: '', destacada: false, platos: [] });
  }
  const p = { id: editP.id, nombre, descripcion: $('#pD').value.trim(), precio, foto: editP.foto, disponible: editP.disponible, mas: editP.mas || [], menos: editP.menos || [] };
  const viejo = buscarPlato(p.id);
  if (viejo && viejo.c.id === catId) viejo.c.platos[viejo.c.platos.indexOf(viejo.p)] = p;
  else { if (viejo) viejo.c.platos.splice(viejo.c.platos.indexOf(viejo.p), 1); M.categorias.find(c => c.id === catId).platos.push(p) }
  cerrar($('#shP')); marcar(); pintarPlatos(); pintarFiltros();
  toast(editP._nuevo ? 'Plato agregado. Falta guardar.' : 'Plato cambiado. Falta guardar.');
};
$('#pDel').onclick = () => confirmar(`Vas a quitar «${editP.nombre}» de tu menú. Si solo se acabó por hoy, mejor márcalo como agotado.`, () => {
  const f = buscarPlato(editP.id); if (f) f.c.platos.splice(f.c.platos.indexOf(f.p), 1);
  cerrar($('#shP')); marcar(); pintarPlatos(); pintarFiltros(); toast('Plato eliminado. Falta guardar.');
});

// ---------- Filtros ----------
function pintarFiltros() {
  $('#listaF').innerHTML = M.filtros.map(f => {
    const n = D.cuantos({ ...f, activo: true }, M);
    return `<div class="fil"><div><h3>${f.emoji ? esc(f.emoji) + ' ' : ''}${esc(f.nombre)}</h3><p class="sm">${n} ${n === 1 ? 'plato' : 'platos'}${f.activo === false ? ' · apagado, tus clientes no lo ven' : ''}</p></div>
      <div class="acts"><button class="sw" role="switch" aria-checked="${f.activo !== false}" data-fon="${esc(f.id)}" aria-label="Mostrar el filtro ${esc(f.nombre)}"><i></i></button><button class="ed" data-fed="${esc(f.id)}">Editar</button></div></div>`;
  }).join('') || '<p class="vacio">No hay filtros. Toca «Volver a buscar en la carta» o crea uno.</p>';
}
function pintarListaF() {
  const f = { ...editF, palabras: $('#fW').value.split(',').map(s => s.trim()).filter(Boolean), activo: true };
  $('#fL').innerHTML = M.categorias.map(c => c.platos.length ? `<div class="gr">${esc(c.nombre)}</div>` + c.platos.map(p => {
    const mas = (editF._mas[p.id] ?? (p.mas || []).includes(f.id)), menos = (editF._menos[p.id] ?? (p.menos || []).includes(f.id));
    const au = D.auto(f, p, c), on = (au && !menos) || mas;
    return `<label><input type="checkbox" data-fp="${esc(p.id)}" ${on ? 'checked' : ''}>${esc(p.nombre)}${au ? '<small>por palabra</small>' : ''}</label>`;
  }).join('') : '').join('');
}
function abrirFiltro(id) {
  const f = id && M.filtros.find(x => x.id === id);
  editF = f ? { ...f, palabras: [...(f.palabras || [])] } : { id: nid('f'), nombre: '', emoji: '', palabras: [], activo: true, propio: true };
  editF._nuevo = !f; editF._mas = {}; editF._menos = {};
  $('#shFT').textContent = f ? 'Editar filtro' : 'Nuevo filtro';
  $('#fN').value = editF.nombre; $('#fE').value = editF.emoji; $('#fW').value = (editF.palabras || []).join(', ');
  $('#fWw').hidden = editF.regla === 'sincarne'; $('#fRegla').hidden = editF.regla !== 'sincarne';
  $('#fDel').hidden = !f;
  pintarListaF(); abrir('#shF'); setTimeout(() => $('#fN').focus(), 50);
}
$('#fW').addEventListener('input', () => { editF._mas = {}; editF._menos = {}; pintarListaF() });
$('#fL').onchange = e => {
  const cb = e.target.closest('[data-fp]'); if (!cb) return;
  const pid = cb.dataset.fp, { c, p } = buscarPlato(pid);
  const f = { ...editF, palabras: $('#fW').value.split(',').map(s => s.trim()).filter(Boolean), activo: true };
  const au = D.auto(f, p, c);
  editF._mas[pid] = cb.checked && !au; editF._menos[pid] = !cb.checked && au;
};
$('#fF').onsubmit = e => {
  e.preventDefault();
  const nombre = $('#fN').value.trim(); if (!nombre) { $('#fN').focus(); return }
  const f = { id: editF.id, nombre, emoji: $('#fE').value.trim(), palabras: editF.regla ? [] : $('#fW').value.split(',').map(s => s.trim()).filter(Boolean),
    regla: editF.regla, activo: editF.activo !== false, propio: !!editF.propio, editado: true };
  M.categorias.forEach(c => c.platos.forEach(p => {
    if (editF._mas[p.id] !== undefined || editF._menos[p.id] !== undefined) {
      p.mas = (p.mas || []).filter(x => x !== f.id); p.menos = (p.menos || []).filter(x => x !== f.id);
      if (editF._mas[p.id]) p.mas.push(f.id); if (editF._menos[p.id]) p.menos.push(f.id);
    }
  }));
  const i = M.filtros.findIndex(x => x.id === f.id); if (i >= 0) M.filtros[i] = f; else M.filtros.push(f);
  cerrar($('#shF')); marcar(); pintarFiltros(); toast(editF._nuevo ? 'Filtro creado. Falta guardar.' : 'Filtro cambiado. Falta guardar.');
};
$('#fDel').onclick = () => confirmar(`Vas a quitar el filtro «${editF.nombre}». Los platos no se borran.`, () => {
  M.filtros = M.filtros.filter(x => x.id !== editF.id);
  M.categorias.forEach(c => c.platos.forEach(p => { p.mas = (p.mas || []).filter(x => x !== editF.id); p.menos = (p.menos || []).filter(x => x !== editF.id) }));
  cerrar($('#shF')); marcar(); pintarFiltros(); toast('Filtro eliminado. Falta guardar.');
});
$('#regen').onclick = () => {
  const antes = M.filtros.length; M.filtros = D.generarFiltros(M); marcar(); pintarFiltros();
  toast(`Listo: ${M.filtros.length} filtros según tu carta${M.filtros.length !== antes ? ` (antes ${antes})` : ''}. Falta guardar.`);
};

// ---------- General ----------
function confirmar(texto, si) { $('#shCD').textContent = texto; onSi = si; abrir('#shC') }
$('#cSi').onclick = () => { cerrar($('#shC')); onSi && onSi(); onSi = null };
function pestana(f) {
  $('#tP').setAttribute('aria-selected', !f); $('#tF').setAttribute('aria-selected', f);
  $('#sPlatos').hidden = f; $('#sFiltros').hidden = !f;
}
$('#tP').onclick = () => pestana(false); $('#tF').onclick = () => pestana(true);
$('#q').addEventListener('input', pintarPlatos);
$('#nuevo').onclick = () => abrirPlato(null);
$('#nuevoF').onclick = () => abrirFiltro(null);
document.addEventListener('click', e => {
  const t = e.target;
  const ok = t.closest('[data-ok]'), ed = t.closest('[data-ed]'), pr = t.closest('[data-precio]'), nu = t.closest('[data-nuevo]'), fon = t.closest('[data-fon]'), fed = t.closest('[data-fed]');
  if (ok) { const { p } = buscarPlato(ok.dataset.ok); p.disponible = !p.disponible; marcar(); pintarPlatos(); toast(p.disponible ? `${p.nombre}: sí hay.` : `${p.nombre}: agotado.`) }
  else if (ed) abrirPlato(ed.dataset.ed);
  else if (pr) abrirPlato(pr.dataset.precio, null, 'precio');
  else if (nu) abrirPlato(null, nu.dataset.nuevo);
  else if (fon) { const f = M.filtros.find(x => x.id === fon.dataset.fon); f.activo = f.activo === false; f.editado = true; marcar(); pintarFiltros() }
  else if (fed) abrirFiltro(fed.dataset.fed);
  if (t.closest('[data-close]') || t.classList.contains('sheet')) cerrar(t.closest('.sheet'));
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.sheet.show').forEach(cerrar) });
window.addEventListener('beforeunload', e => { if (sucio) { e.preventDefault(); e.returnValue = '' } });

$('#save').onclick = async () => {
  const b = $('#save'); b.disabled = true; b.textContent = 'Guardando…';
  try {
    M = await D.guardar(C, pin, M); sucio = false;
    $('#bar').classList.remove('show');
    toast(D.usaSheets(C) ? 'Guardado. Tus clientes ven el menú nuevo en 1 minuto.' : 'Guardado en este celular. Abre «Ver mi menú» para verlo.');
  } catch (err) {
    $('#barT').textContent = 'No se pudo guardar. Revisa tu internet y vuelve a intentar.';
  } finally { b.disabled = false; b.textContent = 'Guardar cambios' }
};
$('#reset').onclick = () => confirmar('Vas a borrar los cambios de este ejemplo y volver al menú original.', async () => {
  D.borrarDemo(); sucio = false; M = await D.leer(C); pintarPlatos(); pintarFiltros(); $('#bar').classList.remove('show'); toast('Ejemplo restablecido.');
});

async function entrar() {
  $('#vLogin').hidden = true; $('#vPanel').hidden = false;
  M = await D.leer(C);
  pintarPlatos(); pintarFiltros();
}
$('#fLogin').onsubmit = async e => {
  e.preventDefault();
  const v = $('#pin').value.trim(); $('#lgE').hidden = true; $('#lgB').disabled = true; $('#lgB').textContent = 'Revisando…';
  try {
    if (await D.verificarPin(C, v)) { pin = v; try { sessionStorage.setItem(SES, v) } catch (x) { } await entrar() }
    else { $('#lgE').textContent = 'Ese PIN no es. Vuelve a intentar.'; $('#lgE').hidden = false; $('#pin').select() }
  } catch (x) { $('#lgE').textContent = 'No hay conexión. Revisa tu internet.'; $('#lgE').hidden = false }
  finally { $('#lgB').disabled = false; $('#lgB').textContent = 'Entrar' }
};

(async () => {
  try { C = await D.leerConfig() } catch (e) { C = {} }
  document.documentElement.style.setProperty('--acc', C.colorDetalles || '#C8211B');
  const n = C.nombre || 'tu negocio';
  document.title = 'Panel · ' + n; $('#lgT').textContent = 'Panel de ' + n; $('#pT').textContent = 'Panel de ' + n;
  $('#lgDemo').hidden = !C.demo; $('#demoN').hidden = D.usaSheets(C);
  let guardado = ''; try { guardado = sessionStorage.getItem(SES) || '' } catch (e) { }
  if (guardado) { pin = guardado; try { if (await D.verificarPin(C, pin)) return entrar() } catch (e) { } }
  $('#vLogin').hidden = false; setTimeout(() => $('#pin').focus(), 50);
})();
})();
