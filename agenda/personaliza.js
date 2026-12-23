// personaliza.js · Demo con el nombre (y el tipo) de cada negocio.
// Solo en MODO DEMO (sin n8nUrl): el enlace ...index.html?b=Barbería%20Los%20Pibes&c=Piedecuesta
// muestra ese nombre y esa ciudad, para mandarle a cada prospecto "su" demo.
// Con &n=odontología (o spa, veterinaria, salón de uñas...) también cambia los servicios,
// los profesionales y las palabras ("odontólogo" en vez de "barbero").
// En modo real no hace nada: manda lo que esté en config.js y en n8n.
(function () {
  // Palabras de la web y del panel. Un negocio real puede poner las suyas en config.js → textos.
  const TEXTOS_BASE = { pro: 'barbero', Pro: 'Barbero', pros: 'barberos', clientes: 'clientes', servicio: 'corte', poste: true, eslogan: 'Tu próximo corte, aquí' };
  const pro = (id, nombre, especialidad, color, horario) => Object.assign({ id, nombre, especialidad, color }, horario ? { horario } : {});
  const sv = (id, nombre, duracion, precio, detalle) => ({ id, nombre, duracion, precio, detalle });

  // El mismo sistema de agenda para otros negocios de citas.
  const NICHOS_DEMO = {
    peluqueria: {
      textos: { pro: 'estilista', Pro: 'Estilista', pros: 'estilistas', servicio: 'cita', poste: false, eslogan: 'Tu próxima cita de belleza, aquí' },
      servicios: [sv('corte', 'Corte y peinado', 45, 35000, 'Lavado incluido'), sv('color', 'Color completo', 120, 120000, 'Tinte profesional'), sv('mechas', 'Mechas', 150, 180000, 'Balayage o babylights'), sv('cepillado', 'Cepillado', 40, 30000, 'Liso o con ondas'), sv('keratina', 'Keratina', 180, 220000, 'Alisado y brillo')],
      barberos: [pro('caro', 'Carolina', 'Color y mechas', '#c2648f'), pro('juli', 'Juliana', 'Cortes y peinados', '#7a5cc7'), pro('andres', 'Andrés', 'Cortes modernos', '#0f9d8a', '2-6 10:00-19:00')],
    },
    'salon de unas': {
      textos: { pro: 'manicurista', Pro: 'Manicurista', pros: 'manicuristas', servicio: 'cita', poste: false, eslogan: 'Tus uñas perfectas, sin esperar' },
      servicios: [sv('manicure', 'Manicure tradicional', 45, 25000, 'Limado, cutícula y esmalte'), sv('semi', 'Semipermanente', 60, 45000, 'Dura hasta 3 semanas'), sv('acrilicas', 'Uñas acrílicas', 120, 90000, 'Largo a tu gusto'), sv('pedicure', 'Pedicure spa', 60, 40000, 'Exfoliación y masaje'), sv('retiro', 'Retiro', 30, 15000, 'Retiro de semipermanente')],
      barberos: [pro('vale', 'Valentina', 'Diseños y decoración', '#d9468a'), pro('lau', 'Laura', 'Acrílicas', '#7a5cc7'), pro('dayana', 'Dayana', 'Pedicure', '#0f9d8a')],
    },
    'cejas y pestanas': {
      textos: { pro: 'especialista', Pro: 'Especialista', pros: 'especialistas', servicio: 'cita', poste: false, eslogan: 'Tu mirada, en las mejores manos' },
      servicios: [sv('diseno', 'Diseño de cejas', 30, 25000, 'Con hilo o cera'), sv('laminado', 'Laminado de cejas', 60, 70000, 'Efecto peinado'), sv('lifting', 'Lifting de pestañas', 60, 80000, 'Curva natural por 6 semanas'), sv('extensiones', 'Extensiones pelo a pelo', 120, 150000, 'Look natural')],
      barberos: [pro('paula', 'Paula', 'Cejas', '#b5651d'), pro('sofi', 'Sofía', 'Pestañas', '#7a5cc7')],
    },
    spa: {
      textos: { pro: 'terapeuta', Pro: 'Terapeuta', pros: 'terapeutas', servicio: 'masaje', poste: false, eslogan: 'Tu momento de descanso, a un clic' },
      servicios: [sv('relajante', 'Masaje relajante', 60, 90000, 'Aceites esenciales'), sv('descontracturante', 'Masaje descontracturante', 60, 110000, 'Espalda y cuello'), sv('facial', 'Limpieza facial', 60, 85000, 'Profunda con extracción'), sv('piedras', 'Piedras calientes', 75, 130000, 'Relajación total')],
      barberos: [pro('mari', 'Mariana', 'Masajes', '#0f9d8a'), pro('ana', 'Ana', 'Faciales', '#c2648f'), pro('camilo', 'Camilo', 'Descontracturantes', '#3b6fd8')],
    },
    odontologia: {
      textos: { pro: 'odontólogo', Pro: 'Odontólogo', pros: 'odontólogos', clientes: 'pacientes', servicio: 'cita', poste: false, eslogan: 'Tu cita odontológica, sin llamadas' },
      servicios: [sv('valoracion', 'Valoración', 30, 0, 'Revisión y plan de tratamiento'), sv('limpieza', 'Limpieza dental', 45, 80000, 'Profilaxis y flúor'), sv('resina', 'Resina', 60, 120000, 'Calza del color del diente'), sv('blanqueamiento', 'Blanqueamiento', 90, 450000, 'En consultorio'), sv('ortodoncia', 'Control de ortodoncia', 30, 70000, 'Ajuste de brackets')],
      barberos: [pro('dra-paula', 'Dra. Paula', 'Odontología general', '#1e7fd6'), pro('dr-andres', 'Dr. Andrés', 'Ortodoncia', '#0f9d8a', '2-6 08:00-17:00')],
    },
    veterinaria: {
      textos: { pro: 'veterinario', Pro: 'Veterinario', pros: 'veterinarios', clientes: 'mascotas', servicio: 'cita', poste: false, eslogan: 'La cita de tu mascota, en un minuto' },
      servicios: [sv('consulta', 'Consulta general', 30, 50000, 'Revisión completa'), sv('vacuna', 'Vacunación', 20, 45000, 'Según su carné'), sv('bano', 'Baño y peluquería', 90, 60000, 'Corte, uñas y oídos'), sv('desparasitacion', 'Desparasitación', 20, 30000, 'Interna y externa')],
      barberos: [pro('dra-lina', 'Dra. Lina', 'Medicina general', '#5f9a52'), pro('dr-felipe', 'Dr. Felipe', 'Cirugía', '#3b6fd8'), pro('estefa', 'Estefanía', 'Peluquería canina', '#d9822b')],
    },
    fisioterapia: {
      textos: { pro: 'fisioterapeuta', Pro: 'Fisioterapeuta', pros: 'fisioterapeutas', clientes: 'pacientes', servicio: 'sesión', poste: false, eslogan: 'Tu sesión de terapia, sin llamadas' },
      servicios: [sv('valoracion', 'Valoración', 45, 70000, 'Evaluación inicial'), sv('sesion', 'Sesión de fisioterapia', 60, 80000, 'Terapia manual y ejercicios'), sv('deportiva', 'Fisioterapia deportiva', 60, 90000, 'Lesiones y recuperación'), sv('drenaje', 'Drenaje linfático', 60, 85000, 'Posoperatorio')],
      barberos: [pro('ft-carlos', 'Carlos', 'Deportiva', '#3b6fd8'), pro('ft-diana', 'Diana', 'Rehabilitación', '#0f9d8a')],
    },
    'clinica estetica': {
      textos: { pro: 'especialista', Pro: 'Especialista', pros: 'especialistas', clientes: 'pacientes', servicio: 'cita', poste: false, eslogan: 'Tu tratamiento, agendado en un minuto' },
      servicios: [sv('valoracion', 'Valoración', 30, 0, 'Diagnóstico de piel'), sv('limpieza', 'Limpieza facial profunda', 60, 120000, 'Con hidratación'), sv('depilacion', 'Depilación láser', 30, 150000, 'Por zona'), sv('reductor', 'Masaje reductor', 60, 90000, 'Moldea y reafirma')],
      barberos: [pro('dra-ana', 'Dra. Ana', 'Medicina estética', '#c2648f'), pro('kathe', 'Katherine', 'Cosmetología', '#7a5cc7')],
    },
    'estudio de tatuajes': {
      textos: { pro: 'tatuador', Pro: 'Tatuador', pros: 'tatuadores', servicio: 'sesión', poste: false, eslogan: 'Tu próxima pieza, agendada' },
      servicios: [sv('cotizacion', 'Cotización y diseño', 30, 0, 'Revisamos tu idea'), sv('pequeno', 'Tatuaje pequeño', 60, 150000, 'Hasta 7 cm'), sv('mediano', 'Tatuaje mediano', 180, 400000, 'Hasta 15 cm'), sv('piercing', 'Piercing', 30, 60000, 'Joya incluida')],
      barberos: [pro('nico', 'Nico', 'Realismo', '#0e1010'), pro('mafe', 'Mafe', 'Fine line', '#c2648f')],
    },
    gimnasio: {
      textos: { pro: 'entrenador', Pro: 'Entrenador', pros: 'entrenadores', servicio: 'clase', poste: false, eslogan: 'Tu clase o valoración, sin llamadas' },
      servicios: [sv('valoracion', 'Valoración física', 30, 0, 'Peso, medidas y plan'), sv('funcional', 'Clase funcional', 60, 15000, 'Grupal, todos los niveles'), sv('spinning', 'Spinning', 45, 15000, 'Cupos limitados'), sv('personal', 'Entrenamiento personalizado', 60, 40000, 'Uno a uno')],
      barberos: [pro('coach-juan', 'Juan', 'Fuerza', '#3b6fd8'), pro('coach-laura', 'Laura', 'Funcional y spinning', '#d9468a')],
    },
    restaurante: {
      textos: { pro: 'zona', Pro: 'Zona', pros: 'zonas', servicio: 'reserva', poste: false, eslogan: 'Reserve su mesa en un minuto' },
      servicios: [sv('mesa2', 'Mesa para 2', 90, 0, 'Sin costo de reserva'), sv('mesa4', 'Mesa para 4', 90, 0, 'Sin costo de reserva'), sv('mesa8', 'Mesa para 8 o más', 120, 0, 'Cumpleaños y reuniones')],
      barberos: [pro('salon', 'Salón', 'Adentro', '#c8211b'), pro('terraza', 'Terraza', 'Al aire libre', '#0f9d8a')],
    },
  };
  // Nombres que la gente escribe distinto.
  const ALIAS = { unas: 'salon de unas', manicure: 'salon de unas', pestanas: 'cejas y pestanas', cejas: 'cejas y pestanas', tatuajes: 'estudio de tatuajes', estetica: 'clinica estetica', odontologo: 'odontologia', dental: 'odontologia', consultorio: 'odontologia', fisio: 'fisioterapia', peluqueria: 'peluqueria', salon: 'peluqueria' };

  function clave(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function nichoDe(t) {
    const k = clave(t);
    if (!k) return null;
    if (NICHOS_DEMO[k]) return NICHOS_DEMO[k];
    for (const a of Object.keys(ALIAS)) if (k.split(' ').includes(a) || k === a) return NICHOS_DEMO[ALIAS[a]];
    return null;
  }
  function textosDe(cfg) {
    return Object.assign({}, TEXTOS_BASE, (cfg && cfg.textos) || {});
  }
  function limpio(v, max) {
    return String(v || '').replace(/[<>"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  }
  function personalizarDemo(cfg, busqueda) {
    if (String(cfg.n8nUrl || '').trim()) return cfg;
    const q = new URLSearchParams(busqueda || '');
    const nombre = limpio(q.get('b'), 60);
    const n = nichoDe(q.get('n'));
    if (!nombre && !n) return cfg;
    const out = Object.assign({}, cfg);
    if (n) {
      out.textos = Object.assign({}, TEXTOS_BASE, n.textos);
      out.eslogan = out.textos.eslogan;
      out.servicios = n.servicios.map((s) => Object.assign({}, s));
      out.barberos = n.barberos.map((b) => Object.assign({}, b));
    }
    if (nombre) {
      out.nombre = nombre;
      const ciudad = limpio(q.get('c'), 40);
      if (ciudad) { out.ciudad = ciudad; out.direccion = ciudad; }
      out.mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(nombre + (ciudad ? ' ' + ciudad : ''));
    }
    return out;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { personalizarDemo, textosDe, NICHOS_DEMO };
  if (typeof window !== 'undefined') {
    window.textosNegocio = textosDe;
    if (window.BARBERIA) window.BARBERIA = personalizarDemo(window.BARBERIA, window.location.search);
  }
})();
