import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const FONT = 'Arial, Helvetica, sans-serif';

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function svgDoc(width, height, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#FFFFFF"/>
  <defs>
    <marker id="flecha" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto">
      <polygon points="0 0, 10 4, 0 8" fill="#1F4E79"/>
    </marker>
  </defs>
  ${body}
</svg>`;
}

function texto(x, y, value, opts = {}) {
  const anchor = opts.anchor || 'start';
  const size = opts.size || 13;
  const weight = opts.bold ? '700' : '400';
  const fill = opts.fill || '#1A1A1A';
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(value)}</text>`;
}

function caja(x, y, w, h, lineas, estilo) {
  const paleta = {
    persona: ['#E8F1FA', '#1F4E79'],
    sistema: ['#E7F6EF', '#0B6E4F'],
    externo: ['#F8F1E7', '#8A5A2B'],
    contenedor: ['#FFFFFF', '#1F4E79'],
    componente: ['#F4F7FB', '#1F4E79'],
    store: ['#F7F4EA', '#6B5B3A'],
  };
  const [fill, stroke] = paleta[estilo] || paleta.contenedor;
  const inicio = y + (h - lineas.length * 18) / 2 + 14;
  const lineasSvg = lineas
    .map((linea, i) => texto(x + w / 2, inicio + i * 18, linea, {
      anchor: 'middle',
      size: i === 0 ? 14 : 12,
      bold: i === 0,
      fill: '#1A1A1A',
    }))
    .join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>${lineasSvg}`;
}

function hline(x1, x2, y) {
  const [a, b] = x1 < x2 ? [x1, x2] : [x2, x1];
  return `<line x1="${a}" y1="${y}" x2="${b}" y2="${y}" stroke="#1F4E79" stroke-width="1.6" marker-end="url(#flecha)"/>`;
}

function vline(x, y1, y2) {
  const [a, b] = y1 < y2 ? [y1, y2] : [y2, y1];
  return `<line x1="${x}" y1="${a}" x2="${x}" y2="${b}" stroke="#1F4E79" stroke-width="1.6" marker-end="url(#flecha)"/>`;
}

function ortho(x1, y1, x2, y2, via) {
  if (via === 'h') {
    const mid = Math.round((x1 + x2) / 2);
    return `<polyline points="${x1},${y1} ${mid},${y1} ${mid},${y2} ${x2},${y2}" fill="none" stroke="#1F4E79" stroke-width="1.6" marker-end="url(#flecha)"/>`;
  }
  const mid = Math.round((y1 + y2) / 2);
  return `<polyline points="${x1},${y1} ${x1},${mid} ${x2},${mid} ${x2},${y2}" fill="none" stroke="#1F4E79" stroke-width="1.6" marker-end="url(#flecha)"/>`;
}

function leyenda(items, x, y, w) {
  const alto = 26 + items.length * 22;
  let cuerpo = `<rect x="${x}" y="${y}" width="${w}" height="${alto}" fill="#FFFFFF" stroke="#1F4E79" stroke-width="1.4"/>`;
  cuerpo += texto(x + 12, y + 18, 'Leyenda', { bold: true, size: 13, fill: '#1F4E79' });
  items.forEach((item, i) => {
    const yy = y + 34 + i * 22;
    cuerpo += `<rect x="${x + 12}" y="${yy - 11}" width="16" height="12" fill="${item.fill}" stroke="${item.stroke}" stroke-width="1.4"/>`;
    cuerpo += texto(x + 36, yy, item.label, { size: 12 });
  });
  return cuerpo;
}

function titulo(value) {
  return texto(40, 32, value, { bold: true, size: 18, fill: '#1F4E79' });
}

const LEYENDA_C4 = [
  { fill: '#E8F1FA', stroke: '#1F4E79', label: 'Persona' },
  { fill: '#E7F6EF', stroke: '#0B6E4F', label: 'Sistema de software' },
  { fill: '#F8F1E7', stroke: '#8A5A2B', label: 'Sistema externo' },
  { fill: '#FFFFFF', stroke: '#1F4E79', label: 'Contenedor' },
  { fill: '#F4F7FB', stroke: '#1F4E79', label: 'Componente' },
  { fill: '#F7F4EA', stroke: '#6B5B3A', label: 'Base de datos' },
];

function contexto() {
  const w = 1180;
  const h = 760;
  let b = titulo('C4 — Nivel 1. Contexto de Piedra Azul');
  const personas = [
    ['Paciente', '[Person]', 'Reserva y cancela su cita'],
    ['Agendador', '[Person]', 'Arma la agenda del día'],
    ['Médico / terapista', '[Person]', 'Atiende y consulta'],
    ['Administrador', '[Person]', 'Configura la disponibilidad'],
  ];
  personas.forEach((p, i) => {
    const y = 70 + i * 130;
    b += caja(40, y, 250, 100, [p[0], p[1], p[2]], 'persona');
    b += hline(290, 460, y + 50);
  });
  b += caja(460, 70, 280, 490, ['Piedra Azul', '[Software System]', 'Reserva de citas médicas', 'y de terapia'], 'sistema');
  b += hline(740, 850, 300);
  b += caja(850, 230, 290, 140, ['Keycloak', '[Software System]', 'Emite y firma el JWT', 'Realm piedraazul'], 'externo');
  b += texto(760, 284, 'OIDC / JWKS', { size: 12, fill: '#1F4E79' });
  b += texto(300, 108, 'HTTPS', { size: 12, fill: '#1F4E79' });
  b += leyenda(LEYENDA_C4.slice(0, 3), 40, 620, 360);
  return svgDoc(w, h, b);
}

function contenedores() {
  const w = 1180;
  const h = 820;
  let b = titulo('C4 — Nivel 2. Contenedores');
  b += caja(40, 250, 200, 100, ['Usuario', '[Person]', 'Navegador web'], 'persona');
  b += hline(240, 310, 300);
  b += caja(310, 220, 250, 160, ['Aplicación web', '[Container: Angular 19]', 'SPA servida por Nginx', 'Puerto 4200 → 80'], 'contenedor');
  b += hline(560, 640, 300);
  b += caja(640, 180, 250, 160, ['API Piedra Azul', '[Container: Spring Boot 3.4]', 'Monolito modular', 'Puerto 8080'], 'contenedor');
  b += hline(890, 960, 230);
  b += caja(960, 160, 190, 120, ['PostgreSQL', '[Container: Postgres 16]', 'Puerto 5432'], 'store');
  b += vline(765, 340, 430);
  b += caja(640, 430, 250, 130, ['Keycloak', '[Container: Keycloak 26]', 'Puerto público 8180', 'Realm piedraazul'], 'externo');
  b += texto(250, 284, 'HTTPS', { size: 11, fill: '#1F4E79' });
  b += texto(575, 284, 'REST JSON', { size: 11, fill: '#1F4E79' });
  b += texto(900, 214, 'JDBC', { size: 11, fill: '#1F4E79' });
  b += texto(778, 400, 'JWT', { size: 11, fill: '#1F4E79' });
  b += leyenda(LEYENDA_C4.filter((item) => item.label !== 'Sistema de software' && item.label !== 'Componente'), 40, 640, 420);
  return svgDoc(w, h, b);
}

function componentes() {
  const w = 1180;
  const h = 760;
  let b = titulo('C4 — Nivel 3. Componentes de la API');
  b += `<rect x="30" y="48" width="1120" height="680" fill="#FBFCFE" stroke="#1F4E79" stroke-width="1.5"/>`;
  b += texto(48, 74, 'Contenedor: API Piedra Azul  [Container: Spring Boot 3.4]', { bold: true, size: 14, fill: '#1F4E79' });

  b += caja(60, 110, 240, 90, ['Identidad', '[Component]', 'JWT y Keycloak'], 'componente');
  b += caja(60, 250, 240, 90, ['Disponibilidad', '[Component]', 'Ventana y franjas'], 'componente');
  b += caja(60, 470, 240, 90, ['Citas', '[Component]', 'Agenda, RF6 y RF7'], 'componente');

  b += caja(460, 150, 250, 200, ['Núcleo', '[Component]', 'TimeRange, estados', 'y excepciones'], 'componente');
  b += caja(460, 470, 250, 90, ['Personas', '[Component]', 'Pacientes y médicos'], 'componente');
  b += caja(860, 460, 250, 110, ['PostgreSQL', '[Container: Postgres 16]', 'Tablas JPA'], 'store');

  b += hline(300, 460, 155);
  b += texto(330, 146, 'usa', { size: 12, fill: '#1F4E79' });
  b += hline(300, 460, 295);
  b += texto(330, 286, 'usa', { size: 12, fill: '#1F4E79' });
  b += `<line x1="180" y1="470" x2="180" y2="340" stroke="#1F4E79" stroke-width="1.6" marker-end="url(#flecha)"/>`;
  b += texto(192, 410, 'fachada', { size: 12, fill: '#1F4E79' });
  b += hline(300, 460, 515);
  b += texto(330, 506, 'puertos', { size: 12, fill: '#1F4E79' });
  b += hline(710, 860, 515);
  b += texto(740, 506, 'JPA', { size: 12, fill: '#1F4E79' });

  b += texto(48, 600, 'Identidad y Disponibilidad usan el núcleo. Citas usa la fachada de Disponibilidad y la de Personas.', { size: 13 });
  b += leyenda(LEYENDA_C4.filter((item) => item.label === 'Componente' || item.label === 'Base de datos'), 48, 640, 400);
  return svgDoc(w, h, b);
}

function escenarios() {
  const w = 1180;
  const h = 980;
  let b = titulo('4+1 — Vista de escenarios');
  const casos = [
    ['RF1', 'Listar citas por médico y fecha', 'Agendador'],
    ['RF2', 'Agendar cita por la web', 'Paciente'],
    ['RF3', 'Configurar disponibilidad', 'Administrador'],
    ['RF4', 'Exportar la jornada a CSV', 'Médico'],
    ['RF5', 'Consultar citas por cédula', 'Agendador'],
    ['RF6', 'Cancelar con 2 días y justificación', 'Paciente'],
    ['RF7', 'Reporte gráfico por mes y médico', 'Médico'],
    ['Extra', 'Reagendar una cita programada', 'Médico'],
  ];
  casos.forEach((caso, i) => {
    const y = 60 + i * 100;
    b += caja(40, y, 220, 72, [caso[2], '[Person]'], 'persona');
    b += hline(260, 420, y + 36);
    b += caja(420, y, 520, 72, [`${caso[0]}. ${caso[1]}`, '[Use case]'], 'contenedor');
  });
  b += leyenda([{ fill: '#E8F1FA', stroke: '#1F4E79', label: 'Actor principal' }, { fill: '#FFFFFF', stroke: '#1F4E79', label: 'Escenario / caso de uso' }], 40, 880, 460);
  return svgDoc(w, h, b);
}

function logica() {
  const w = 1180;
  const h = 620;
  let b = titulo('4+1 — Vista lógica');
  const mods = [
    [40, 70, 'identidad', 'Usuarios, roles, JWT'],
    [320, 70, 'personas', 'Paciente y médico'],
    [600, 70, 'disponibilidad', 'Ventana y periodos'],
    [880, 70, 'citas', 'Agenda, cancelación, reporte'],
  ];
  mods.forEach(([x, y, nombre, detalle]) => {
    b += caja(x, y, 250, 100, [nombre, '[Paquete]', detalle], 'componente');
    b += vline(x + 125, 170, 280);
  });
  b += `<line x1="165" y1="280" x2="1005" y2="280" stroke="#1F4E79" stroke-width="1.6"/>`;
  b += vline(585, 280, 360);
  b += caja(420, 360, 330, 100, ['nucleo', '[Paquete]', 'Value objects y reglas comunes'], 'componente');
  b += texto(40, 500, 'Los cuatro módulos de negocio dependen del núcleo. El núcleo no depende de ellos.', { size: 13 });
  b += leyenda([{ fill: '#F4F7FB', stroke: '#1F4E79', label: 'Paquete lógico' }], 40, 530, 280);
  return svgDoc(w, h, b);
}

function proceso() {
  const w = 1200;
  const h = 420;
  let b = titulo('4+1 — Vista de proceso. Cancelación RF6');
  const pasos = [
    ['Paciente', '[Person]'],
    ['Página Angular', '[Container: Angular]'],
    ['CitaController', '[Component]'],
    ['GestionarCitaService', '[Component]'],
    ['Cita', '[Domain]'],
    ['PostgreSQL', '[Container: Postgres]'],
  ];
  pasos.forEach((paso, i) => {
    const x = 30 + i * 195;
    b += caja(x, 120, 180, 90, paso, i === 0 ? 'persona' : i === 5 ? 'store' : 'componente');
    if (i < pasos.length - 1) {
      b += hline(x + 180, x + 195, 165);
    }
  });
  b += texto(40, 270, 'Orden: el paciente escribe la justificación, la SPA llama PUT /api/citas/{id}/cancelacion,', { size: 13 });
  b += texto(40, 292, 'el servicio toma la fecha de hoy y el dominio exige dos días de anticipación antes de guardar.', { size: 13 });
  b += texto(40, 314, 'Si el plazo no se cumple, la respuesta es 409 y la fila no cambia de estado.', { size: 13 });
  b += leyenda([
    { fill: '#E8F1FA', stroke: '#1F4E79', label: 'Actor' },
    { fill: '#F4F7FB', stroke: '#1F4E79', label: 'Componente en proceso' },
    { fill: '#F7F4EA', stroke: '#6B5B3A', label: 'Persistencia' },
  ], 40, 345, 520);
  return svgDoc(w, h, b);
}

function desarrollo() {
  const w = 1100;
  const h = 640;
  let b = titulo('4+1 — Vista de desarrollo');
  b += caja(40, 70, 1020, 70, ['Piedra-Azul', '[Repositorio Git]'], 'sistema');
  const ramas = [
    ['backend', '[Módulo Maven]', 'com.piedraazul.*'],
    ['frontend', '[Módulo Angular]', 'domain / application / infrastructure / presentation'],
    ['keycloak', '[Configuración]', 'realm-piedraazul.json'],
    ['prototipos', '[HTML estático]', 'RF4 y RF5'],
  ];
  ramas.forEach((rama, i) => {
    const x = 40 + (i % 2) * 520;
    const y = 190 + Math.floor(i / 2) * 160;
    b += caja(x, y, 480, 110, rama, 'contenedor');
  });
  b += leyenda([{ fill: '#E7F6EF', stroke: '#0B6E4F', label: 'Repositorio' }, { fill: '#FFFFFF', stroke: '#1F4E79', label: 'Módulo de código' }], 40, 540, 420);
  return svgDoc(w, h, b);
}

function fisica() {
  const w = 1280;
  const h = 640;
  let b = titulo('4+1 — Vista física y despliegue en la nube');
  b += caja(30, 150, 200, 100, ['Navegador', '[Device]', 'HTTPS'], 'persona');
  b += hline(230, 280, 200);
  b += caja(280, 130, 250, 140, ['Frontend', '[Container: Nginx + Angular]', 'Cloudflare Pages', 'o contenedor'], 'contenedor');
  b += hline(530, 590, 200);
  b += caja(590, 130, 250, 140, ['API', '[Container: Spring Boot]', 'Contenedor gratuito'], 'contenedor');
  b += hline(840, 910, 170);
  b += caja(910, 120, 250, 120, ['Keycloak', '[Container: Keycloak 26]', 'Mismo proveedor'], 'externo');
  b += vline(715, 270, 360);
  b += caja(590, 360, 250, 110, ['PostgreSQL', '[Container: Postgres 16]', 'Neon, plan gratuito'], 'store');
  b += texto(30, 520, 'En local, docker compose usa los puertos 4200, 8080, 5432 y 8180.', { size: 13 });
  b += texto(30, 542, 'En la nube cambian los hosts, no los contenedores ni los protocolos.', { size: 13 });
  b += leyenda(
    LEYENDA_C4.filter((item) => ['Persona', 'Contenedor', 'Sistema externo', 'Base de datos'].includes(item.label)),
    700,
    500,
    340,
  );
  return svgDoc(w, h, b);
}

function cicd() {
  const w = 1200;
  const h = 420;
  let b = titulo('Diseño del esquema CI/CD');
  const pasos = [
    ['Git push', '[GitHub]'],
    ['Integración', '[GitHub Actions]'],
    ['Pruebas', '[mvn test]'],
    ['Build', '[ng build + Docker]'],
    ['Despliegue', '[Nube gratuita]'],
  ];
  pasos.forEach((paso, i) => {
    const x = 30 + i * 230;
    b += caja(x, 120, 200, 90, paso, 'contenedor');
    if (i < pasos.length - 1) b += hline(x + 200, x + 230, 165);
  });
  b += texto(40, 270, 'Una falla en mvn test o en ng build detiene el despliegue. Solo la rama main publica.', { size: 13 });
  b += texto(40, 292, 'El pull request ejecuta integración y pruebas, sin desplegar.', { size: 13 });
  b += leyenda([{ fill: '#FFFFFF', stroke: '#1F4E79', label: 'Etapa del pipeline' }], 40, 330, 320);
  return svgDoc(w, h, b);
}

function piramide() {
  const w = 900;
  const h = 560;
  let b = titulo('Pirámide de pruebas');
  b += `<polygon points="450,80 250,200 650,200" fill="#F4F7FB" stroke="#1F4E79" stroke-width="2"/>`;
  b += texto(450, 155, 'Aceptación', { anchor: 'middle', bold: true, size: 16 });
  b += texto(450, 176, 'RF6 por HTTP', { anchor: 'middle', size: 12 });
  b += `<polygon points="250,210 160,330 740,330" fill="#E8F1FA" stroke="#1F4E79" stroke-width="2"/>`;
  b += texto(450, 270, 'Sistema', { anchor: 'middle', bold: true, size: 16 });
  b += texto(450, 292, 'FlujoAgendamientoTest', { anchor: 'middle', size: 12 });
  b += `<polygon points="160,340 80,450 820,450" fill="#E7F6EF" stroke="#0B6E4F" stroke-width="2"/>`;
  b += texto(450, 395, 'Integración', { anchor: 'middle', bold: true, size: 16 });
  b += texto(450, 417, 'CitaPersistenciaIntegracionTest', { anchor: 'middle', size: 12 });
  b += `<polygon points="80,460 20,540 880,540" fill="#F8F1E7" stroke="#8A5A2B" stroke-width="2"/>`;
  b += texto(450, 508, 'Unitarias  ·  dominio y servicios con dobles  ·  mayoría de las 153 pruebas', { anchor: 'middle', bold: true, size: 14 });
  return svgDoc(w, h, b);
}

function tablero() {
  const w = 1180;
  const h = 720;
  let b = titulo('Planificación de los tres sprints');
  b += texto(40, 58, 'Reconstrucción a partir del historial de Git y del enunciado. No es una captura de Jira.', { size: 13, fill: '#444444' });
  const sprints = [
    ['Sprint 1 · 26 a 28 sep 2026', ['Módulos de dominio', 'Agenda y franjas', 'Prototipo RF1–RF3', 'Pruebas unitarias']],
    ['Sprint 2 · 9 a 13 oct 2026', ['CSV y cédula', 'Keycloak y JWT', 'OWASP ZAP', 'Diagramas SAD']],
    ['Sprint 3 · nov 2026', ['RF6 cancelación', 'API del reporte y CI', 'Pantalla del reporte', 'Despliegue en la nube']],
  ];
  sprints.forEach((sprint, i) => {
    const x = 40 + i * 380;
    b += `<rect x="${x}" y="80" width="350" height="560" fill="#F7F9FC" stroke="#1F4E79" stroke-width="1.6"/>`;
    b += texto(x + 175, 112, sprint[0], { anchor: 'middle', bold: true, size: 14, fill: '#1F4E79' });
    sprint[1].forEach((tarjeta, j) => {
      const hecho = !(i === 2 && j >= 2);
      b += caja(x + 24, 140 + j * 110, 302, 80, [tarjeta, hecho ? 'Hecho' : 'Por hacer'], hecho ? 'sistema' : 'externo');
    });
  });
  return svgDoc(w, h, b);
}

const FIGURAS = [
  ['01-c4-contexto', contexto],
  ['02-c4-contenedores', contenedores],
  ['03-c4-componentes', componentes],
  ['04-escenarios', escenarios],
  ['05-vista-logica', logica],
  ['06-vista-proceso', proceso],
  ['07-vista-desarrollo', desarrollo],
  ['08-vista-fisica', fisica],
  ['09-cicd', cicd],
  ['10-piramide', piramide],
  ['11-sprints', tablero],
];

export function renderFiguras(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const rutas = {};
  for (const [nombre, construir] of FIGURAS) {
    const svg = construir();
    const pngPath = path.join(dir, `${nombre}.png`);
    const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1400 }, background: '#FFFFFF' });
    fs.writeFileSync(pngPath, resvg.render().asPng());
    rutas[nombre] = pngPath;
  }
  return rutas;
}
