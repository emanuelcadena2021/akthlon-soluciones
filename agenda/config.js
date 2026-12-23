// config.js · Los datos de TU barbería. Es el único archivo que cambias para cada cliente.
// En modo real (con n8n), la web toma estos mismos datos desde el nodo "Datos de la barbería"
// del flujo, así que lo que manda es lo que esté en n8n. Mantén los dos iguales.

window.BARBERIA = {
  // ---------- Conexión
  // Vacío = MODO DEMO: las citas se guardan en este navegador (sirve para mostrar y vender).
  // Con la URL del webhook de n8n = MODO REAL: Google Calendar + WhatsApp.
  // Ejemplo: 'https://tu-n8n.com/webhook/barberia-api'
  n8nUrl: '',
  claveDemo: '1234', // clave del panel SOLO en modo demo. En modo real la clave está en n8n.

  // ---------- El negocio
  nombre: 'Barbería El Clásico',
  eslogan: 'Tu próximo corte, aquí',
  ciudad: 'Piedecuesta',
  direccion: 'Piedecuesta, Santander',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Piedecuesta%20Santander',
  whatsapp: '', // número para hablar con la barbería (se muestra al cliente)
  politicaDatosUrl: '', // link a tu política de tratamiento de datos (Ley 1581). Si está vacío se muestra el texto corto.

  // ---------- Horario
  // 1 = lunes ... 7 = domingo. Puedes partir el día: "1-5 09:00-13:00,14:00-19:00"
  horario: '1-5 09:00-19:00; 6 09:00-17:00',
  horarioTexto: 'Lunes a viernes de 9:00 a. m. a 7:00 p. m. · Sábados de 9:00 a. m. a 5:00 p. m.',
  offset: '-05:00', // hora de Colombia (no cambia en el año)
  intervaloMin: 15, // cada cuántos minutos se ofrece un horario (9:00, 9:15, 9:30...)
  anticipacionMin: 60, // no se puede reservar con menos de 60 minutos de anticipación
  diasMaximos: 30, // se puede reservar hasta 30 días adelante

  // ---------- Servicios (id sin espacios ni tildes; duración en minutos; precio en COP)
  servicios: [
    { id: 'corte', nombre: 'Corte', duracion: 30, precio: 25000, detalle: 'Máquina y tijera, con lavado' },
    { id: 'barba', nombre: 'Barba', duracion: 20, precio: 15000, detalle: 'Perfilado con toalla caliente' },
    { id: 'corte-barba', nombre: 'Corte + barba', duracion: 45, precio: 35000, detalle: 'El combo completo' },
    { id: 'cejas', nombre: 'Cejas', duracion: 15, precio: 8000, detalle: 'Perfilado con cuchilla' },
    { id: 'tinte', nombre: 'Tinte', duracion: 60, precio: 45000, detalle: 'Color o cubrir canas' },
  ],

  // ---------- Si el negocio NO es una barbería (spa, uñas, odontología, veterinaria...), descomenta y ajusta:
  // textos: { negocio: 'un consultorio odontológico', pro: 'odontólogo', Pro: 'Odontólogo', pros: 'odontólogos', clientes: 'pacientes', poste: false, eslogan: 'Tu cita odontológica, sin llamadas' },
  // (en "barberos" van entonces los profesionales: odontólogos, terapeutas, manicuristas...)

  // ---------- Barberos (id sin espacios ni tildes; "horario" es opcional: si no lo pones usa el del negocio)
  barberos: [
    { id: 'dani', nombre: 'Dani', especialidad: 'Degradados', color: '#0f9d8a' },
    { id: 'leo', nombre: 'Leo', especialidad: 'Barba y perfilado', color: '#3b6fd8' },
    { id: 'sara', nombre: 'Sara', especialidad: 'Cortes clásicos y tinte', color: '#d9822b', horario: '2-6 10:00-19:00' },
  ],
};
