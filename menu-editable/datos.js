// Menú editable de AKTHLON: de dónde se lee la carta, cómo se guarda y cómo salen los filtros.
// Lo usan el menú del cliente (index.html) y el panel del dueño (panel.html). No se toca por cliente.
window.MenuDatos = (() => {
  const LLAVE = 'akthlon-menu-editable:' + location.pathname.replace(/[^/]*$/, '');
  // Modo demo: los cambios quedan en este celular. Si el navegador no deja guardar, quedan mientras la página esté abierta.
  let memoria = null;
  const guardarLocal = v => { try { localStorage.setItem(LLAVE, v) } catch (e) { memoria = v } };
  const leerLocal = () => { try { return localStorage.getItem(LLAVE) || memoria } catch (e) { return memoria } };

  // Filtros que se buscan solos en la carta. Si un filtro no aparece en ningún plato, no se muestra.
  // "palabras" se buscan en el nombre y la descripción del plato, sin importar tildes ni mayúsculas.
  const DICCIONARIO = [
    { id: 'res', nombre: 'Carne de res', emoji: '🥩', palabras: ['carne', 'res', 'lomo', 'punta de anca', 'churrasco', 'sobrebarriga', 'molida', 'bistec', 'parrilla'] },
    { id: 'pollo', nombre: 'Pollo', emoji: '🍗', palabras: ['pollo', 'pechuga', 'alitas', 'nuggets', 'apanado'] },
    { id: 'cerdo', nombre: 'Cerdo', emoji: '🥓', palabras: ['cerdo', 'tocineta', 'tocino', 'chicharron', 'chorizo', 'costilla', 'jamon', 'pernil', 'lechona'] },
    { id: 'salchicha', nombre: 'Salchicha', emoji: '🌭', palabras: ['salchicha', 'perro', 'perros', 'salchipapa'] },
    { id: 'mar', nombre: 'Pescado y mariscos', emoji: '🐟', palabras: ['pescado', 'mojarra', 'tilapia', 'trucha', 'salmon', 'atun', 'camaron', 'camarones', 'mariscos', 'langostinos', 'pulpo', 'calamar'] },
    { id: 'queso', nombre: 'Con queso', emoji: '🧀', palabras: ['queso', 'cheddar', 'mozzarella', 'gratinado', 'parmesano', 'quesudo'] },
    { id: 'huevo', nombre: 'Con huevo', emoji: '🍳', palabras: ['huevo', 'huevos'] },
    { id: 'picante', nombre: 'Picante', emoji: '🌶️', palabras: ['picante', 'jalapeno', 'jalapenos', 'chile', 'aji', 'diabla', 'buffalo'] },
    { id: 'compartir', nombre: 'Para compartir', emoji: '👥', palabras: ['para 2', 'para 3', 'para 4', 'para 6', 'compartir', 'familia', 'familiar', 'combo'] },
    { id: 'sincarne', nombre: 'Sin carne', emoji: '🥗', regla: 'sincarne', palabras: [] }
  ];
  // Palabras que dicen que un plato lleva carne aunque no diga cuál (para no marcarlo "Sin carne").
  const LLEVA_CARNE = ['hamburguesa', 'hamburguesas', 'burger', 'picada', 'bandeja', 'burrito', 'taco', 'tacos', 'shawarma', 'kebab', 'carnes'];
  const ES_BEBIDA = ['bebida', 'bebidas', 'jugo', 'jugos', 'gaseosa', 'gaseosas', 'agua', 'cerveza', 'cervezas', 'limonada', 'cafe', 'malteada', 'coctel', 'cocteles', 'soda'];

  const norm = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const tiene = (texto, palabras) => { const t = ' ' + norm(texto) + ' '; return (palabras || []).some(p => { const w = norm(p); return w && t.includes(' ' + w + ' ') }) };
  const textoPlato = p => (p.nombre || '') + ' ' + (p.descripcion || '');
  const CARNES = ['res', 'pollo', 'cerdo', 'salchicha', 'mar'];

  function auto(f, p, cat) {
    if (f.regla === 'sincarne') {
      if (tiene(cat && cat.nombre, ES_BEBIDA) || tiene(p.nombre, ES_BEBIDA)) return false;
      if (!(p.descripcion || '').trim()) return false; // sin ingredientes no se adivina
      if (tiene(textoPlato(p), LLEVA_CARNE)) return false;
      return !DICCIONARIO.filter(d => CARNES.includes(d.id)).some(d => tiene(textoPlato(p), d.palabras));
    }
    return tiene(textoPlato(p), f.palabras);
  }
  // Etiquetas finales de un plato: las automáticas, más las que el dueño puso, menos las que quitó.
  function etiquetas(p, cat, filtros) {
    const mas = p.mas || [], menos = p.menos || [];
    return (filtros || []).filter(f => f.activo !== false && ((auto(f, p, cat) && !menos.includes(f.id)) || mas.includes(f.id))).map(f => f.id);
  }
  function cuantos(f, menu) { let n = 0; (menu.categorias || []).forEach(c => (c.platos || []).forEach(p => { if (etiquetas(p, c, [f]).length) n++ })); return n }
  // Arma la lista de filtros según la carta. Deja los que el dueño creó o cambió.
  function generarFiltros(menu) {
    const propios = (menu.filtros || []).filter(f => f.propio);
    const viejos = Object.fromEntries((menu.filtros || []).map(f => [f.id, f]));
    const nuevos = DICCIONARIO.map(d => viejos[d.id] && viejos[d.id].editado ? viejos[d.id] : { ...d, activo: true })
      .filter(f => cuantos({ ...f, activo: true }, menu) > 0);
    return [...nuevos, ...propios.filter(f => !nuevos.some(n => n.id === f.id))];
  }

  function limpiar(menu) {
    const m = { categorias: [], filtros: [] };
    (menu && menu.categorias || []).forEach(c => m.categorias.push({
      id: String(c.id || ''), nombre: String(c.nombre || ''), nota: String(c.nota || ''), destacada: !!c.destacada,
      platos: (c.platos || []).map(p => ({ id: String(p.id || ''), nombre: String(p.nombre || ''), descripcion: String(p.descripcion || ''),
        precio: Math.max(0, Math.round(Number(p.precio) || 0)), foto: String(p.foto || ''), disponible: p.disponible !== false,
        mas: (p.mas || []).map(String), menos: (p.menos || []).map(String) }))
    }));
    m.filtros = Array.isArray(menu && menu.filtros) ? menu.filtros.map(f => ({ id: String(f.id), nombre: String(f.nombre || ''), emoji: String(f.emoji || ''),
      palabras: (f.palabras || []).map(String), regla: f.regla ? String(f.regla) : undefined, activo: f.activo !== false, propio: !!f.propio, editado: !!f.editado })) : null;
    if (menu && menu.actualizado) m.actualizado = String(menu.actualizado);
    return m;
  }

  async function json(u) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); return r.json() }
  const usaSheets = C => C.fuente === 'sheets' && /^https:\/\/script\.google\.com\//.test(C.apiUrl || '');

  async function leerConfig() { return json('config.json') }
  // Lee la carta: de Google Sheets si el negocio lo tiene, si no de este celular (modo demo) o de menu.json.
  async function leer(C) {
    let m = null;
    if (usaSheets(C)) {
      try { const r = await json(C.apiUrl + '?accion=menu&t=' + Date.now()); if (r && r.ok && r.menu) m = r.menu } catch (e) { /* si falla, se usa menu.json */ }
    } else {
      try { const g = leerLocal(); if (g) m = JSON.parse(g) } catch (e) { }
    }
    if (!m) m = await json('menu.json');
    m = limpiar(m);
    if (!m.filtros) m.filtros = generarFiltros(m);
    return m;
  }
  async function enviar(C, cuerpo) {
    const r = await fetch(C.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo) });
    if (!r.ok) throw new Error('red');
    return r.json();
  }
  async function verificarPin(C, pin) {
    if (usaSheets(C)) return (await enviar(C, { accion: 'pin', pin })).ok === true;
    return String(pin) === String(C.pinDemo || '1234');
  }
  async function guardar(C, pin, menu) {
    const m = limpiar(menu); m.actualizado = new Date().toISOString();
    if (usaSheets(C)) { const r = await enviar(C, { accion: 'guardar', pin, menu: m }); if (!r.ok) throw new Error(r.error || 'No se pudo guardar'); return m }
    guardarLocal(JSON.stringify(m)); return m;
  }
  function borrarDemo() { memoria = null; try { localStorage.removeItem(LLAVE) } catch (e) { } }

  return { DICCIONARIO, norm, tiene, auto, etiquetas, cuantos, generarFiltros, limpiar, leerConfig, leer, guardar, verificarPin, borrarDemo, usaSheets };
})();
