// motor.js · AKTHLON Reservas
// La lógica de horarios del sistema: calcula los huecos libres, valida reservas
// y lee/escribe las citas de Google Calendar.
// La usan la web (index.html), el panel (panel.html) y el flujo de n8n.
// El bloque entre <motor> y </motor> está COPIADO dentro de los nodos de código
// del flujo de n8n. Si lo cambias, corre: node herramientas/actualiza-motor.js
// <motor>
function crearMotor() {
  const M = {};
  const dos = (n) => String(n).padStart(2, '0');
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // ---------- texto y números
  M.limpia = (s, n = 200) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  M.cop = (n) => '$' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  M.normalizaCelular = (t) => {
    let d = String(t ?? '').replace(/\D/g, '');
    if (d.length === 10 && d[0] === '3') d = '57' + d;
    return /^573\d{9}$/.test(d) ? d : '';
  };

  // ---------- horas ("HH:MM" <-> minutos del día)
  M.minutos = (h) => {
    const m = String(h ?? '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m || +m[1] > 24 || +m[2] > 59) return NaN;
    return +m[1] * 60 + +m[2];
  };
  M.hhmm = (min) => dos(Math.floor(min / 60)) + ':' + dos(min % 60);
  M.hora12 = (h) => {
    const min = typeof h === 'number' ? h : M.minutos(h);
    let hh = Math.floor(min / 60);
    const sufijo = hh >= 12 ? 'p. m.' : 'a. m.';
    hh = hh % 12 || 12;
    return hh + ':' + dos(min % 60) + ' ' + sufijo;
  };

  // ---------- fechas ("YYYY-MM-DD"), con el desfase horario del negocio (Colombia: -05:00)
  const offMin = (offset) => {
    const m = String(offset || '-05:00').match(/^([+-])(\d{2}):(\d{2})$/);
    return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : -300;
  };
  M.validaFecha = (f) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f))) return false;
    const ms = Date.parse(f + 'T12:00:00Z');
    return !isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === f;
  };
  M.diaSemana = (f) => { const w = new Date(Date.parse(f + 'T12:00:00Z')).getUTCDay(); return w === 0 ? 7 : w; };
  M.sumaDias = (f, n) => new Date(Date.parse(f + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  M.ms = (fecha, min, offset) => Date.parse(fecha + 'T' + M.hhmm(min) + ':00' + (offset || '-05:00'));
  M.fechaDe = (ms, offset) => new Date(ms + offMin(offset) * 60000).toISOString().slice(0, 10);
  M.horaDe = (ms, offset) => new Date(ms + offMin(offset) * 60000).toISOString().slice(11, 16);
  M.isoLocal = (ms, offset) => M.fechaDe(ms, offset) + 'T' + M.horaDe(ms, offset) + ':00' + (offset || '-05:00');
  M.fechaLegible = (f) => {
    const d = new Date(Date.parse(f + 'T12:00:00Z'));
    return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()];
  };

  // ---------- horario: "1-5 09:00-13:00,14:00-19:00; 6 09:00-17:00"  (1 = lunes ... 7 = domingo)
  M.parseHorario = (texto) => {
    const t = {};
    for (const parte of String(texto || '').split(';')) {
      const m = parte.trim().match(/^([\d,\-\s]+?)\s+(\d.*)$/);
      if (!m) continue;
      const dias = [];
      for (const x of m[1].split(',')) {
        const [a, b] = x.split('-').map((n) => parseInt(n, 10));
        if (!Number.isFinite(a)) continue;
        for (let k = a; k <= (Number.isFinite(b) ? b : a); k++) if (k >= 1 && k <= 7) dias.push(k);
      }
      const tramos = m[2].split(',').map((r) => r.trim().split('-').map(M.minutos))
        .filter((r) => r.length === 2 && r[0] >= 0 && r[1] > r[0]);
      for (const d of dias) t[d] = (t[d] || []).concat(tramos);
    }
    return t;
  };
  M.tramosDelDia = (horario, fecha) => M.parseHorario(horario)[M.diaSemana(fecha)] || [];

  // ---------- catálogo
  M.servicio = (cfg, id) => (cfg.servicios || []).find((s) => s.id === id);
  M.barbero = (cfg, id) => (cfg.barberos || []).find((b) => b.id === id);
  M.horarioDe = (cfg, b) => (b && b.horario) || cfg.horario;
  M.hoy = (ahora, cfg) => M.fechaDe(ahora, cfg.offset);
  M.configPublica = (cfg) => ({
    nombre: cfg.nombre, eslogan: cfg.eslogan, ciudad: cfg.ciudad, direccion: cfg.direccion, mapsUrl: cfg.mapsUrl,
    whatsapp: cfg.whatsapp, offset: cfg.offset, horario: cfg.horario, horarioTexto: cfg.horarioTexto,
    intervaloMin: cfg.intervaloMin, anticipacionMin: cfg.anticipacionMin, diasMaximos: cfg.diasMaximos,
    politicaDatosUrl: cfg.politicaDatosUrl, textos: cfg.textos || null,
    servicios: (cfg.servicios || []).map((s) => ({ id: s.id, nombre: s.nombre, duracion: s.duracion, precio: s.precio, detalle: s.detalle || '' })),
    barberos: (cfg.barberos || []).map((b) => ({ id: b.id, nombre: b.nombre, especialidad: b.especialidad || '', color: b.color || '', horario: b.horario || '' })),
  });

  // ---------- huecos libres
  // ocupados: [[inicioMs, finMs], ...] de ese barbero
  M.huecos = ({ fecha, duracion, horario, ocupados = [], ahora = Date.now(), anticipacionMin = 60, intervaloMin = 15, offset = '-05:00' }) => {
    const limite = ahora + anticipacionMin * 60000;
    const paso = Math.max(5, Number(intervaloMin) || 15);
    const out = new Set();
    for (const [a, b] of M.tramosDelDia(horario, fecha)) {
      for (let t = a; t + duracion <= b; t += paso) {
        const ini = M.ms(fecha, t, offset);
        const fin = ini + duracion * 60000;
        if (ini < limite) continue;
        if (ocupados.some(([oi, of]) => ini < of && fin > oi)) continue;
        out.add(M.hhmm(t));
      }
    }
    return [...out].sort();
  };

  // Una cita sin barbero (por ejemplo "Cerrado" en el calendario) bloquea a todos.
  M.ocupadosDe = (citas, barberoId) => citas
    .filter((c) => c.estado !== 'cancelada' && (!c.barbero || c.barbero === barberoId))
    .map((c) => [c.inicio, c.fin]);

  M.disponibilidad = ({ cfg, fecha, servicioId, barberoId, citas = [], ahora = Date.now() }) => {
    const s = M.servicio(cfg, servicioId);
    const vacio = { horas: [], porBarbero: {} };
    if (!s || !M.validaFecha(fecha)) return vacio;
    const hoy = M.hoy(ahora, cfg);
    if (fecha < hoy || fecha > M.sumaDias(hoy, cfg.diasMaximos ?? 30)) return vacio;
    const lista = barberoId && barberoId !== 'cualquiera' ? [M.barbero(cfg, barberoId)].filter(Boolean) : (cfg.barberos || []);
    const porBarbero = {};
    for (const b of lista) {
      porBarbero[b.id] = M.huecos({
        fecha, duracion: s.duracion, horario: M.horarioDe(cfg, b), ocupados: M.ocupadosDe(citas, b.id), ahora,
        anticipacionMin: cfg.anticipacionMin ?? 60, intervaloMin: cfg.intervaloMin ?? 15, offset: cfg.offset || '-05:00',
      });
    }
    return { horas: [...new Set(Object.values(porBarbero).flat())].sort(), porBarbero };
  };

  // "Sin preferencia": el barbero libre a esa hora con menos citas ese día.
  M.eligeBarbero = (disp, hora, preferido, citas = []) => {
    if (preferido && preferido !== 'cualquiera') return (disp.porBarbero[preferido] || []).includes(hora) ? preferido : null;
    const carga = (id) => citas.filter((c) => c.barbero === id && c.cliente).length;
    const libres = Object.keys(disp.porBarbero).filter((id) => disp.porBarbero[id].includes(hora));
    libres.sort((a, b) => carga(a) - carga(b));
    return libres[0] || null;
  };

  // Un día está abierto si al menos un barbero (o el elegido) trabaja.
  M.diaAbierto = (cfg, fecha, barberoId) => {
    const lista = barberoId && barberoId !== 'cualquiera' ? [M.barbero(cfg, barberoId)].filter(Boolean) : (cfg.barberos || []);
    return lista.some((b) => M.tramosDelDia(M.horarioDe(cfg, b), fecha).length > 0);
  };

  // ---------- validar una reserva que llega de la web
  M.validaReserva = ({ cfg, datos, ahora = Date.now() }) => {
    const d = datos || {};
    const mal = (error) => ({ ok: false, status: 400, error });
    const servicio = M.servicio(cfg, String(d.servicio || ''));
    if (!servicio) return mal('Elige un servicio de la lista.');
    const barbero = String(d.barbero || 'cualquiera');
    if (barbero !== 'cualquiera' && !M.barbero(cfg, barbero)) return mal('Ese barbero no existe.');
    const fecha = String(d.fecha || '');
    if (!M.validaFecha(fecha)) return mal('La fecha no es válida.');
    const hoy = M.hoy(ahora, cfg);
    if (fecha < hoy) return mal('Esa fecha ya pasó.');
    if (fecha > M.sumaDias(hoy, cfg.diasMaximos ?? 30)) return mal(`Solo se puede reservar con ${cfg.diasMaximos ?? 30} días de anticipación.`);
    const hora = String(d.hora || '');
    if (!Number.isFinite(M.minutos(hora))) return mal('La hora no es válida.');
    const cliente = M.limpia(d.cliente, 40).replace(/[<>{}|\\]/g, '');
    if (cliente.length < 2) return mal('Escribe tu nombre.');
    const telefono = M.normalizaCelular(d.telefono);
    if (!telefono) return mal('Escribe un celular colombiano de 10 dígitos (empieza por 3).');
    if (d.acepta !== true) return mal('Debes aceptar el tratamiento de tus datos para reservar.');
    return { ok: true, valores: { servicio: servicio.id, barbero, fecha, hora, cliente, telefono, origen: M.limpia(d.origen, 20) || 'web' } };
  };

  // ---------- decidir una reserva con las citas de ese día
  M.planificaReserva = ({ cfg, v, citas = [], ahora = Date.now() }) => {
    const ocupado = (error) => ({ ok: false, status: 409, error });
    if (citas.some((c) => c.cliente && c.telefono === v.telefono && c.estado !== 'cancelada')) {
      return ocupado('Ya tienes una cita ese día. Si quieres cambiarla, escríbenos por WhatsApp.');
    }
    const disp = M.disponibilidad({ cfg, fecha: v.fecha, servicioId: v.servicio, barberoId: v.barbero, citas, ahora });
    const barbero = M.eligeBarbero(disp, v.hora, v.barbero, citas);
    if (!barbero) return ocupado('Ese horario se acaba de ocupar. Elige otro, por favor.');
    const s = M.servicio(cfg, v.servicio);
    const inicio = M.ms(v.fecha, M.minutos(v.hora), cfg.offset);
    const cita = {
      barbero, servicio: s.id, cliente: v.cliente, telefono: v.telefono, estado: 'pendiente', origen: v.origen || 'web',
      inicio, fin: inicio + s.duracion * 60000, precio: s.precio,
    };
    return { ok: true, cita, evento: M.evento(cfg, cita) };
  };

  // ---------- Google Calendar
  M.evento = (cfg, c) => {
    const b = M.barbero(cfg, c.barbero) || { nombre: c.barbero };
    const s = M.servicio(cfg, c.servicio) || { nombre: c.servicio, precio: 0 };
    return {
      summary: `${b.nombre} · ${s.nombre} · ${c.cliente}`,
      description: [
        `Barbero: ${c.barbero}`, `Servicio: ${c.servicio}`, `Cliente: ${c.cliente}`, `WhatsApp: +${c.telefono}`,
        `Precio: ${M.cop(s.precio)}`, `Estado: ${c.estado || 'pendiente'}`, `Origen: ${c.origen || 'web'}`,
        'Agendada por el sistema de reservas AKTHLON',
      ].join('\n'),
      inicio: M.isoLocal(c.inicio, cfg.offset),
      fin: M.isoLocal(c.fin, cfg.offset),
    };
  };

  // Lee un evento de Google Calendar. También entiende bloqueos hechos a mano:
  //  "[Dani] Almuerzo" bloquea solo a Dani; un evento sin barbero (p. ej. "Cerrado") bloquea a todos.
  M.leeEvento = (ev, cfg) => {
    if (!ev || !ev.id || !ev.start || ev.status === 'cancelled') return null;
    if (ev.transparency === 'transparent') return null; // evento marcado como "Disponible"
    const desc = String(ev.description || '');
    const campo = (k) => ((desc.match(new RegExp('^' + k + ':[ \\t]*(.+)$', 'mi')) || [])[1] || '').trim();
    const off = cfg.offset || '-05:00';
    let inicio, fin;
    if (ev.start.dateTime) {
      inicio = Date.parse(ev.start.dateTime);
      fin = Date.parse((ev.end && ev.end.dateTime) || ev.start.dateTime);
    } else if (ev.start.date) {
      inicio = Date.parse(ev.start.date + 'T00:00:00' + off);
      fin = Date.parse(((ev.end && ev.end.date) || M.sumaDias(ev.start.date, 1)) + 'T00:00:00' + off);
    }
    if (!Number.isFinite(inicio) || !Number.isFinite(fin)) return null;
    let barbero = campo('Barbero').toLowerCase();
    if (!barbero) { const tag = String(ev.summary || '').match(/\[([^\]]+)\]/); if (tag) barbero = tag[1].trim().toLowerCase(); }
    const b = (cfg.barberos || []).find((x) => x.id === barbero || String(x.nombre).toLowerCase() === barbero);
    const cliente = campo('Cliente');
    return {
      id: ev.id, barbero: b ? b.id : '', servicio: campo('Servicio'), cliente,
      telefono: campo('WhatsApp').replace(/\D/g, ''), estado: campo('Estado').toLowerCase() || (cliente ? 'pendiente' : ''),
      origen: campo('Origen'), inicio, fin, titulo: M.limpia(ev.summary, 80), bloqueo: !cliente,
      precio: (M.servicio(cfg, campo('Servicio')) || {}).precio || 0,
    };
  };

  // Lo que ve el cliente después de reservar.
  M.citaPublica = (c, cfg) => {
    const b = M.barbero(cfg, c.barbero) || { nombre: c.barbero || 'Barbería' };
    const s = M.servicio(cfg, c.servicio) || { nombre: c.servicio || '', precio: 0, duracion: Math.round((c.fin - c.inicio) / 60000) };
    const fecha = M.fechaDe(c.inicio, cfg.offset);
    const hora = M.horaDe(c.inicio, cfg.offset);
    return {
      id: c.id, fecha, hora, horaFin: M.horaDe(c.fin, cfg.offset), fechaLegible: M.fechaLegible(fecha), hora12: M.hora12(hora),
      barbero: c.barbero, barberoNombre: b.nombre, servicio: c.servicio, servicioNombre: s.nombre, precio: s.precio, duracion: s.duracion,
    };
  };
  // Lo que ve la barbería en el panel.
  M.citaPanel = (c, cfg) => Object.assign(M.citaPublica(c, cfg), {
    cliente: c.cliente, telefono: c.telefono, estado: c.estado, bloqueo: !!c.bloqueo, titulo: c.titulo || '',
    inicioMin: M.minutos(M.horaDe(c.inicio, cfg.offset)),
    finMin: M.fechaDe(c.fin, cfg.offset) > M.fechaDe(c.inicio, cfg.offset) ? 1440 : M.minutos(M.horaDe(c.fin, cfg.offset)),
  });

  // ---------- mensajes de WhatsApp (API de Meta). Los parámetros de plantilla van en UNA línea:
  // Meta rechaza saltos de línea, tabulaciones o más de 4 espacios seguidos.
  M.plantilla = (cfg, to, nombre, params, extra = []) => ({
    mensaje: {
      messaging_product: 'whatsapp', to: String(to), type: 'template',
      template: {
        name: nombre, language: { code: cfg.idiomaPlantillas || 'es' },
        components: [{ type: 'body', parameters: params.map((t) => ({ type: 'text', text: M.limpia(t, 300) || '-' })) }].concat(extra),
      },
    },
  });
  M.texto = (to, cuerpo) => ({ mensaje: { messaging_product: 'whatsapp', to: String(to), type: 'text', text: { body: String(cuerpo).slice(0, 4000), preview_url: true } } });
  M.avisados = (cfg, barberoId) => {
    const b = M.barbero(cfg, barberoId) || {};
    return [...new Set([].concat(cfg.avisosA || [], b.telefono || []).map(M.normalizaCelular).filter(Boolean))];
  };

  return M;
}
// </motor>

(function (raiz) {
  const M = crearMotor();
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  if (raiz) raiz.MotorReservas = M;
})(typeof window !== 'undefined' ? window : null);
