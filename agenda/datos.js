// datos.js · Conecta la web y el panel con las citas.
// MODO DEMO (sin n8nUrl): guarda las citas en este navegador, con citas de ejemplo.
// MODO REAL (con n8nUrl): todo pasa por el webhook de n8n (Google Calendar + WhatsApp).
(function () {
  const local = window.BARBERIA;
  const M = window.MotorReservas;
  const real = !!String(local.n8nUrl || '').trim();
  const LLAVE = 'akthlon-reservas-demo-v1';
  let memoria = null;

  // ---------- modo demo
  function guardar() { try { localStorage.setItem(LLAVE, JSON.stringify(memoria)); } catch (e) { /* sin almacenamiento: queda en memoria */ } }
  function leer() {
    if (memoria) return memoria;
    try {
      const t = localStorage.getItem(LLAVE);
      if (t) { memoria = JSON.parse(t); if (Array.isArray(memoria.citas)) return memoria; }
    } catch (e) { /* almacenamiento bloqueado */ }
    memoria = { citas: ejemplos(local) };
    guardar();
    return memoria;
  }
  // Citas de ejemplo para hoy y mañana, para que el panel no arranque vacío.
  function ejemplos(cfg) {
    const nombres = ['Andrés', 'Camilo', 'Santiago', 'Mateo', 'Julián', 'Felipe', 'Juan David', 'Esteban'];
    const plan = [
      [0, 'dani', '10:00', 'corte'], [0, 'leo', '11:00', 'barba'], [0, 'sara', '15:00', 'corte-barba'],
      [0, 'dani', '16:30', 'corte-barba'], [0, 'leo', '17:30', 'corte'],
      [1, 'dani', '09:30', 'corte'], [1, 'sara', '11:00', 'tinte'], [1, 'leo', '14:00', 'corte-barba'],
    ];
    const hoy = M.hoy(Date.now(), cfg);
    const out = [];
    plan.forEach(([dia, barbero, hora, servicio], i) => {
      const s = M.servicio(cfg, servicio);
      const b = M.barbero(cfg, barbero);
      if (!s || !b) return;
      const fecha = M.sumaDias(hoy, dia);
      const ini = M.ms(fecha, M.minutos(hora), cfg.offset);
      const dentro = M.tramosDelDia(M.horarioDe(cfg, b), fecha).some(([a, z]) => M.minutos(hora) >= a && M.minutos(hora) + s.duracion <= z);
      if (!dentro) return;
      out.push({
        id: 'ejemplo-' + i, barbero, servicio, cliente: nombres[i % nombres.length] + ' (ejemplo)', telefono: '573000000000',
        estado: i % 3 === 0 ? 'confirmada' : 'pendiente', origen: 'ejemplo', inicio: ini, fin: ini + s.duracion * 60000, precio: s.precio,
      });
    });
    return out;
  }
  // Si otra pestaña (la web o el panel) cambia las citas, vuelve a leerlas.
  window.addEventListener('storage', (e) => { if (e.key === LLAVE) memoria = null; });
  const citasDe = (cfg, fecha) => leer().citas.filter((c) => M.fechaDe(c.inicio, cfg.offset) === fecha);

  // ---------- modo real
  async function llamar(cuerpo) {
    const ctrl = new AbortController();
    const reloj = setTimeout(() => ctrl.abort(), 25000);
    try {
      const r = await fetch(local.n8nUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: ctrl.signal,
      });
      let j = null;
      try { j = await r.json(); } catch (e) { /* respuesta sin JSON */ }
      if (!r.ok || !j || j.ok === false) throw new Error((j && j.error) || 'No pudimos conectar con la agenda. Intenta de nuevo en un momento.');
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('La agenda tardó demasiado en responder. Intenta de nuevo.');
      if (e instanceof TypeError) throw new Error('No hay conexión con la agenda. Revisa tu internet e intenta de nuevo.');
      throw e;
    } finally { clearTimeout(reloj); }
  }

  window.Reservas = {
    modo: real ? 'real' : 'demo',

    async config() {
      if (!real) return local;
      const j = await llamar({ accion: 'config' });
      return Object.assign({}, local, j.config || {});
    },

    async disponibilidad(cfg, { fecha, servicio, barbero }) {
      if (real) return (await llamar({ accion: 'disponibilidad', fecha, servicio, barbero })).horas || [];
      return M.disponibilidad({ cfg, fecha, servicioId: servicio, barberoId: barbero, citas: citasDe(cfg, fecha) }).horas;
    },

    async reservar(cfg, datos) {
      if (real) return (await llamar(Object.assign({ accion: 'reservar' }, datos))).cita;
      const v = M.validaReserva({ cfg, datos });
      if (!v.ok) throw new Error(v.error);
      const plan = M.planificaReserva({ cfg, v: v.valores, citas: citasDe(cfg, v.valores.fecha) });
      if (!plan.ok) throw new Error(plan.error);
      const cita = Object.assign({ id: 'demo-' + Date.now().toString(36) }, plan.cita);
      leer().citas.push(cita);
      guardar();
      return M.citaPublica(cita, cfg);
    },

    async agenda(cfg, { fecha, clave }) {
      if (real) return (await llamar({ accion: 'agenda', fecha, clave })).citas || [];
      if (String(clave) !== String(local.claveDemo || '1234')) throw new Error('Clave incorrecta.');
      return citasDe(cfg, fecha).map((c) => M.citaPanel(c, cfg)).sort((a, b) => a.inicioMin - b.inicioMin);
    },

    async cancelar(cfg, { id, clave }) {
      if (real) return llamar({ accion: 'cancelar', id, clave });
      if (String(clave) !== String(local.claveDemo || '1234')) throw new Error('Clave incorrecta.');
      const m = leer();
      m.citas = m.citas.filter((c) => c.id !== id);
      guardar();
      return { ok: true };
    },

    reiniciarDemo() { memoria = { citas: ejemplos(local) }; guardar(); },
    llaveDemo: LLAVE,
  };
})();
