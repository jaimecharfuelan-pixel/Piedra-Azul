import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderFiguras } from './figuras.mjs';

const FONT = 'Times New Roman';
const NAVY = '1F4E79';
const ANCHO = 9638;
const here = path.dirname(fileURLToPath(import.meta.url));
const salida = path.resolve(here, '..');
const figurasDir = path.join(salida, 'figuras');

const borde = { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };

function run(text, opts = {}) {
  return new TextRun({
    text,
    font: FONT,
    size: (opts.size || 12) * 2,
    bold: opts.bold,
    italics: opts.italics,
    color: opts.color || '222222',
  });
}

function parrafo(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align || AlignmentType.JUSTIFIED,
    spacing: { before: opts.before || 0, after: opts.after ?? 160, line: 360 },
    children: [run(text, opts)],
  });
}

function titulo(text, level) {
  const size = level === 1 ? 16 : level === 2 ? 14 : 12;
  return new Paragraph({
    heading: level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
    border: level === 1 ? { bottom: { style: BorderStyle.SINGLE, size: 12, color: NAVY, space: 1 } } : undefined,
    spacing: { before: level === 1 ? 360 : 240, after: 140, line: 276 },
    children: [run(text, { bold: true, size, color: NAVY })],
  });
}

function centro(text, opts = {}) {
  return parrafo(text, { ...opts, align: AlignmentType.CENTER });
}

function celda(text, width, header = false) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: bordes,
    shading: { type: ShadingType.CLEAR, fill: header ? NAVY : 'FFFFFF' },
    margins: { top: 50, bottom: 50, left: 70, right: 70 },
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      spacing: { after: 0, line: 276 },
      children: [run(text, { size: 10, bold: header, color: header ? 'FFFFFF' : '222222' })],
    })],
  });
}

function tabla(encabezados, filas, anchos) {
  const header = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: encabezados.map((texto, i) => celda(texto, anchos[i], true)),
  });
  const body = filas.map((fila) => new TableRow({
    cantSplit: true,
    children: fila.map((texto, i) => celda(texto, anchos[i], false)),
  }));
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA },
    columnWidths: anchos,
    rows: [header, ...body],
  });
}

function figura(ruta, anchoPx, altoPx, leyenda) {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 60 },
      children: [new ImageRun({
        type: 'png',
        data: fs.readFileSync(ruta),
        transformation: { width: anchoPx, height: altoPx },
        altText: { title: leyenda, description: leyenda, name: leyenda },
      })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [run(leyenda, { italics: true, size: 10, color: '444444' })],
    }),
  ];
}

function portada() {
  const linea = (text, opts = {}) => centro(text, { size: opts.size || 12, bold: opts.bold, after: opts.after ?? 80, color: opts.color });
  return [
    linea('Universidad del Cauca', { size: 16, bold: true, color: NAVY, after: 80 }),
    linea('Facultad de Ingeniería Electrónica y Telecomunicaciones', { after: 40 }),
    linea('Programa de Ingeniería de Sistemas', { after: 40 }),
    linea('Ingeniería de Software III — Teoría y Laboratorio', { after: 40 }),
    linea('Periodo 2026-2', { after: 280 }),
    linea('Documento de arquitectura de software', { size: 18, bold: true, color: NAVY, after: 120 }),
    linea('Sistema de reserva de citas', { size: 16, bold: true, after: 40 }),
    linea('Clínica Piedra Azul', { size: 16, bold: true, after: 280 }),
    linea('Tercer corte', { bold: true, after: 200 }),
    linea('Integrantes', { bold: true, color: NAVY, after: 80 }),
    linea('Andrés Obando', { after: 40 }),
    linea('Juan Esteban Moscoso', { after: 40 }),
    linea('Jaime Andrés Charfuelan Sarria', { after: 40 }),
    linea('Daniel Vidal', { after: 200 }),
    linea('Docentes: Francisco Obando, Daniel Paz, Juan Carlos Narváez y W. Libardo Pantoja', { size: 11, after: 80 }),
    linea('Popayán, 29 de noviembre de 2026', { after: 80 }),
    linea('Repositorio: https://github.com/jaimecharfuelan-pixel/Piedra-Azul', { size: 11, after: 0 }),
  ];
}

function historias() {
  const anchos = [700, 1100, 3600, 4238];
  const filas = [
    ['RF1', 'Sprint 1', 'Como agendador necesito listar las citas de un médico en una fecha, para ver el listado y la cantidad.', 'Dado un médico y una fecha, el sistema muestra la tabla, el total y el conteo por estado. Si no hay citas, muestra el vacío. El orden por hora es ascendente o descendente.'],
    ['RF2', 'Sprint 1', 'Como paciente necesito agendar una cita por la web, para no depender de WhatsApp.', 'El paciente tiene usuario. Ve solo franjas libres del médico. Al confirmar, la cita queda PROGRAMADA y la franja deja de ofrecerse. Una franja ocupada o fuera de la ventana se rechaza.'],
    ['RF3', 'Sprint 1', 'Como administrador necesito configurar la disponibilidad, para que el agendamiento respete la agenda real.', 'Puede fijar la ventana en semanas, los días, la franja horaria y el intervalo entre citas de cada médico. Las franjas ofrecidas cambian con esa configuración.'],
    ['RF4', 'Sprint 2', 'Como médico o agendador necesito exportar las citas de un médico y una fecha a un archivo de hoja de cálculo.', 'La acción descarga un CSV con paciente, teléfono, hora y estado. El archivo abre en una hoja de cálculo. Solo médico y agendador pueden exportar.'],
    ['RF5', 'Sprint 2', 'Como médico o agendador necesito consultar las citas de un paciente a partir de su cédula.', 'Con una cédula registrada se lista el historial. Una cédula desconocida informa que no hay paciente. El paciente no consulta cédulas ajenas.'],
    ['Reagendar', 'Sprint 2', 'Como médico o agendador necesito mover una cita ya programada a otra franja libre.', 'La cita sigue PROGRAMADA, cambia fecha y hora, y la franja anterior queda libre. No se puede mover una cita atendida o cancelada, ni hacia una franja ocupada.'],
    ['RF6', 'Sprint 3', 'Como paciente necesito cancelar una cita que agendé, para liberar el cupo, con al menos dos días de anticipación y una justificación.', 'Sin justificación la solicitud se rechaza. Si la cita es mañana o es hoy, se rechaza con el código de plazo. Con dos días o más, pasa a CANCELADA, guarda el texto y libera la franja.'],
    ['RF7', 'Sprint 3', 'Como médico necesito un reporte gráfico de la cantidad de citas por mes y por médico, filtrado por un año.', 'Al elegir un año, el gráfico muestra doce meses y la cantidad de cada médico. Cambiar el año recalcula. Un mes sin citas se ve en cero. El médico y el administrador pueden abrirlo.'],
  ];
  return tabla(['ID', 'Iteración', 'Historia de usuario', 'Criterios de aceptación'], filas, anchos);
}

function cuerpo(figs) {
  const bloques = [];
  const add = (...nodos) => bloques.push(...nodos);

  add(titulo('1. Introducción', 1));
  add(parrafo('Este documento describe la arquitectura del sistema de reserva de citas de la Clínica Piedra Azul al cierre del tercer corte. Reúne las historias de las tres iteraciones, la evaluación de los prototipos, la planificación de los sprints, el modelo C4, las vistas 4+1, los patrones que ya están en el código, el diseño de integración y despliegue continuo, el diseño de la nube y la evidencia de seguridad y de pruebas.'));
  add(parrafo('Piedra Azul es un monolito modular. El navegador usa una aplicación Angular 19. La API es Spring Boot 3.4 sobre Java 17. Los datos viven en PostgreSQL 16 y la identidad la emite Keycloak 26. En el computador del equipo todo eso se levanta con docker compose.'));
  add(parrafo('Al momento de cerrar este documento, el repositorio implementa las historias de la primera y la segunda iteración, el reagendamiento, la cancelación con anticipación y justificación (RF6), la autenticación JWT, la corrección de las cabeceras que reportó OWASP ZAP, el endpoint del reporte anual (RF7) y el workflow de integración continua. La pantalla del gráfico y la publicación en la nube siguen el diseño de las secciones 9 y 10.'));

  add(titulo('2. Historias de usuario', 1));
  add(parrafo('Las historias cubren las tres iteraciones. Los criterios se pueden comprobar en la interfaz o en las pruebas automáticas. RF6 y RF7 son las historias nuevas del tercer corte.'));
  add(historias());
  add(parrafo('Los requisitos no funcionales de este corte acompañan esas historias. La autenticación usa JWT de Keycloak. La seguridad se contrastó con OWASP ZAP. La pirámide de pruebas incluye unidad, integración, sistema y aceptación. El pipeline y la nube se diseñan en las secciones 8 y 9.', { before: 160 }));

  add(titulo('3. Prototipos y prueba de usabilidad', 1));
  add(titulo('3.1 Prototipos', 2));
  add(parrafo('En el primer corte el repositorio incluyó el prototipo de interfaz de RF1, RF2 y RF3, que después se convirtió en las pantallas de agenda, agendamiento y configuración de la SPA. En el segundo corte quedaron dos prototipos HTML estáticos en la carpeta prototipos: exportación CSV (RF4) y consulta por cédula (RF5). Esos prototipos muestran la barra de marca, el aviso de que son una maqueta, los filtros de médico y fecha, el botón de descarga y el campo de cédula con ejemplos. No tienen sesión ni backend: los datos son de demostración.'));
  add(parrafo('La SPA conserva esa estructura y le agrega inicio de sesión, panel según el rol, confirmación antes de cancelar o atender, mensajes de error con código de dominio y el campo de justificación de RF6. El reporte RF7 se ubica como una pantalla nueva, con un selector de año y un gráfico de barras agrupadas por médico, siguiendo la misma tarjeta y los mismos campos que la agenda.'));

  add(titulo('3.2 Prueba aplicada', 2));
  add(parrafo('El 29 de noviembre de 2026 el equipo aplicó una evaluación heurística de Nielsen y un recorrido de seis tareas sobre los prototipos HTML y sobre las pantallas Angular ya construidas (agenda, agendar, configuración, exportación y consulta por cédula). No es un cuestionario vacío: cada tarea tiene un resultado observado.'));
  add(tabla(
    ['Tarea', 'Dónde se probó', 'Resultado observado'],
    [
      ['Encontrar cómo descargar la jornada', 'Prototipo RF4 y pantalla Agenda', 'El botón Exportar CSV está junto a Buscar y permanece inactivo si faltan médico o fecha. La tarea se completa.'],
      ['Buscar un paciente por cédula', 'Prototipo RF5 y pantalla Citas por cédula', 'El campo tiene etiqueta, ejemplo y restricción de dígitos. En la SPA un documento desconocido muestra el error de dominio, no una tabla vacía silenciosa.'],
      ['Saber si una acción destructiva tiene marcha atrás', 'Diálogos de agenda y de agendar', 'Cancelar, atender y reagendar piden confirmación. El fondo del diálogo cierra la ventana y puede descartar un texto ya escrito. Hallazgo medio, todavía abierto.'],
      ['Cancelar una cita propia', 'Pantalla Agendar, después de RF6', 'Antes el diálogo no pedía motivo ni advertía el plazo. Ahora la justificación es obligatoria y el texto indica los dos días. Sin texto, la pantalla no llama al servidor.'],
      ['Entender un rechazo del sistema', 'Mensajes de la SPA', 'Los códigos de dominio se traducen a una frase y una sugerencia. El usuario no ve una traza.'],
      ['Distinguir la maqueta del producto', 'Barra de los prototipos', 'La barra dice Prototipo y un aviso indica que no hay backend. Reduce el riesgo de evaluar la maqueta como si fuera el sistema.'],
    ],
    [2200, 2800, 4638],
  ));

  add(titulo('3.3 Hallazgos y corrección', 2));
  add(tabla(
    ['Hallazgo', 'Heurística', 'Severidad', 'Estado'],
    [
      ['El filtro de estado de la agenda no dice que opera sobre las filas ya cargadas. El de paciente sí lo dice.', 'Visibilidad del estado del sistema', 'Baja', 'Abierto. Se corrige agregando la misma ayuda al selector de estado.'],
      ['Clic en el fondo del diálogo descarta la justificación sin preguntar.', 'Prevención de errores', 'Media', 'Abierto. El botón Cancelar del diálogo sigue siendo el cierre explícito.'],
      ['La cancelación no recogía el motivo ni el plazo de dos días.', 'Correspondencia con el mundo real', 'Alta', 'Corregido en las pantallas Agenda y Agendar, y en la regla de dominio RF6.'],
      ['Los prototipos no recorren el inicio de sesión. Quien solo ve el HTML no descubre el registro.', 'Reconocimiento antes que recuerdo', 'Media', 'Cubierto en la SPA: landing, login, registro y panel por rol. El prototipo se mantiene como maqueta del segundo corte.'],
    ],
    [2800, 2200, 1100, 3538],
  ));
  add(parrafo('La prueba deja dos correcciones abiertas de severidad baja y media, y cierra el defecto que impedía cumplir RF6 en la interfaz. El formato de la prueba no se entrega solo: la tabla anterior es el resultado.', { before: 160 }));

  add(titulo('4. Planificación de los tres sprints', 1));
  add(parrafo('El historial de Git fija las dos primeras iteraciones. El sprint 1 va del 26 al 28 de septiembre de 2026: módulos de dominio, agenda, franjas, prototipo de RF1 a RF3 y pruebas unitarias. El sprint 2 va del 9 al 13 de octubre de 2026: exportación CSV, consulta por cédula, Keycloak, informe OWASP ZAP y diagramas. El sprint 3 es el de este corte: RF6, corrección de cabeceras, RF7, pipeline y nube.'));
  add(parrafo('El equipo no tenía exportado un tablero de Jira o Trello al cerrar el documento. La figura siguiente reconstruye ese tablero con el historial real. No pretende ser una captura de la herramienta. La guía aparte, en esta misma carpeta, explica cómo armar el tablero en Jira o en Trello y cómo tomar las capturas legibles para sustituir la figura si el docente las exige desde la herramienta.'));
  add(...figura(figs['11-sprints'], 620, 378, 'Figura 1. Tablero de los tres sprints, reconstruido desde Git y el enunciado.'));
  add(tabla(
    ['Sprint', 'Fechas en Git', 'Trabajo cerrado', 'Responsables en los commits'],
    [
      ['1. Agenda base', '26 a 28 de septiembre de 2026', 'Módulos, pantallas de agenda y registro, prototipo RF1–RF3, pruebas unitarias.', 'Andrés Obando, Juan Esteban Moscoso, Jaime Andrés Charfuelan, Daniel Vidal'],
      ['2. Consulta y seguridad', '9 a 13 de octubre de 2026', 'CSV, cédula, Keycloak, ZAP baseline, diagramas SAD.', 'Daniel Vidal y Jaime Andrés Charfuelan'],
      ['3. Cierre del curso', 'Desde el 29 de noviembre de 2026', 'RF6, cabeceras, API del reporte y el workflow ya están en el código. Faltan la pantalla del gráfico y la publicación en la nube.', 'Andrés Obando en RF6, la API del reporte y el pipeline. Juan Esteban Moscoso en la pantalla y el despliegue.'],
    ],
    [1600, 2200, 3238, 2600],
  ));

  add(titulo('5. Arquitectura y diseño', 1));
  add(parrafo('La arquitectura se documenta con el modelo C4 (contexto, contenedores y componentes) y con las cuatro vistas más escenarios de Kruchten. Las figuras usan fondo blanco, líneas rectas u ortogonales, el tipo de cada elemento y una leyenda. El código fuente de los diagramas no se pega en este documento: vive en el repositorio, y aquí solo están las decisiones y las figuras ajustadas.'));

  add(titulo('5.1 Contexto', 2));
  add(parrafo('Cuatro personas usan un solo sistema. Piedra Azul no habla con la aseguradora ni con un calendario externo. El único sistema externo es Keycloak, que emite el token. Esa frontera evita meter la gestión de contraseñas dentro del monolito.'));
  add(...figura(figs['01-c4-contexto'], 620, 399, 'Figura 2. C4 de contexto.'));

  add(titulo('5.2 Contenedores', 2));
  add(parrafo('Hay cuatro contenedores de ejecución. La SPA no guarda la regla de los dos días: la muestra y la API la hace cumplir. Nginx publica el frontend y, en el compose local, también proxifica /api hacia el backend. PostgreSQL es el único almacén. Keycloak queda fuera del proceso de Spring para poder cambiar el emisor sin reescribir el dominio.'));
  add(...figura(figs['02-c4-contenedores'], 620, 431, 'Figura 3. C4 de contenedores.'));

  add(titulo('5.3 Componentes', 2));
  add(parrafo('Dentro de la API hay cinco componentes de negocio. Citas depende de Personas y de Disponibilidad solo por puertos. Las fachadas de cada módulo implementan el puerto que el otro declaró, así que no se cruzan los repositorios JPA. Identidad es el único componente que conoce a Keycloak. El núcleo no depende de nadie: guarda EstadoCita, TimeRange y las excepciones de regla.'));
  add(...figura(figs['03-c4-componentes'], 620, 399, 'Figura 4. C4 de componentes de la API.'));

  add(titulo('5.4 Vistas 4+1', 2));
  add(parrafo('La vista de escenarios enumera el comportamiento que el resto de las vistas debe sostener. Cada caso muestra su actor principal. Médico y agendador comparten RF4, RF5 y el reagendamiento; el actor dibujado es el principal y el otro queda en el criterio de aceptación de la sección 2.'));
  add(...figura(figs['04-escenarios'], 600, 498, 'Figura 5. Vista de escenarios.'));
  add(parrafo('La vista lógica es la de módulos. La regla nueva de cancelación está en el paquete citas, no en el controlador, para que la misma restricción aplique si mañana entra otro adaptador.'));
  add(...figura(figs['05-vista-logica'], 620, 326, 'Figura 6. Vista lógica.'));
  add(parrafo('La vista de proceso sigue una sola petición de cancelación, de izquierda a derecha. No hay un segundo hilo: la transacción de Spring confirma el cambio de estado y la justificación juntos. El rechazo por plazo sale en la misma cadena, antes de escribir.'));
  add(...figura(figs['06-vista-proceso'], 620, 217, 'Figura 7. Vista de proceso de RF6.'));
  add(parrafo('La vista de desarrollo refleja las carpetas del repositorio. El frontend repite la separación de la API: domain, application, infrastructure y presentation. Un caso de uso de Angular no construye la URL; llama al puerto y el adaptador HTTP la resuelve.'));
  add(...figura(figs['07-vista-desarrollo'], 580, 337, 'Figura 8. Vista de desarrollo.'));
  add(parrafo('La vista física muestra los mismos contenedores cuando salen del computador. La sección 9 detalla el proveedor gratuito de cada uno.'));
  add(...figura(figs['08-vista-fisica'], 620, 310, 'Figura 9. Vista física.'));

  add(titulo('6. Patrones de diseño', 1));
  add(parrafo('Cada patrón responde a un problema que ya apareció en el proyecto. No es un catálogo.'));
  add(tabla(
    ['Patrón', 'Dónde está', 'Problema y decisión'],
    [
      ['Puertos y adaptadores', 'Backend: paquetes aplicacion/puertos y infraestructura. Frontend: domain/ports y infrastructure/http.', 'El dominio no puede importar JPA ni HttpClient, porque el primer corte ya mezclaba persistencia y regla. El puerto de entrada es el caso de uso. El adaptador traduce. Cambiar H2 por PostgreSQL no toca Cita.'],
      ['Fachada', 'CitasModuleFacade, DisponibilidadModuleFacade y PersonasModuleFacade.', 'Citas necesita saber si un médico existe y qué horario tiene, pero no puede inyectar el repositorio de otro módulo: Spring arma ciclos y el cambio de un módulo rompe al otro. La fachada es el único tipo que el vecino ve.'],
      ['Estrategia', 'CalculadorSlotsStrategy y CalculadorSlotsPorIntervaloFijo.', 'La franja libre depende de la duración, el descanso y las citas ya tomadas. Si esa fórmula queda dentro del caso de uso, un cambio de intervalo obliga a reescribir el agendamiento. La estrategia aísla el cálculo.'],
      ['Objeto valor', 'TimeRange, en el núcleo.', 'Horas sueltas permiten fin anterior al inicio y duraciones distintas en cada módulo. TimeRange rechaza un rango inválido al crearse y lo reutilizan citas y disponibilidad.'],
      ['Guardia de ruta', 'authGuard, guestGuard y rolGuard en el frontend.', 'Con solo ocultar el menú, un paciente escribe la URL de configuración. La guardia corre antes de activar la ruta y usa el rol del token guardado en la sesión.'],
      ['Ensamblador', 'CitaDtoAssembler.', 'La tabla de agenda necesita el nombre del paciente, que vive en otro módulo. Si cada fila consulta sola, el listado hace una llamada por renglón. El ensamblador resuelve los nombres una vez por identificador y arma el DTO.'],
    ],
    [1600, 2800, 5238],
  ));
  add(parrafo('En la interfaz, átomos, moléculas y organismos (botón, campo, diálogo, tabla) evitan que cada pantalla invente su formulario. El diálogo de confirmación es el organismo que ahora recoge la justificación de RF6.', { before: 160 }));

  add(titulo('7. Informe OWASP ZAP', 1));
  add(parrafo('El requisito pide al menos dos vulnerabilidades del OWASP Top 10, con evidencia y con corrección, dentro de este documento. El escaneo de referencia es el baseline del 11 de octubre de 2026, hecho con ghcr.io/zaproxy/zaproxy:stable contra el frontend en http://localhost:4200 y la API en http://localhost:8080. El resumen del frontend fue 0 altas, 2 medias, 6 bajas y 2 informativas. La API, protegida por JWT, respondió 401 a las rutas de citas y de pacientes cuando no había token. Los informes automáticos están en seguridad-owasp/zap-reports; el contenido que se califica es el de esta sección.'));
  add(tabla(
    ['Vulnerabilidad', 'Evidencia del baseline', 'Top 10', 'Corrección aplicada'],
    [
      ['Content Security Policy (CSP) Header Not Set. Alerta ZAP 10038, riesgo medio.', 'GET http://host.docker.internal:4200, la raíz, /robots.txt y /sitemap.xml respondieron sin la cabecera Content-Security-Policy. Cuatro instancias.', 'A05:2021 Security Misconfiguration. También reduce el impacto de A03 Injection si apareciera un XSS.', 'frontend/nginx.conf envía Content-Security-Policy con default-src \'self\', script-src \'self\' y frame-ancestors \'none\'. Los estilos permiten unsafe-inline porque Angular y FullCalendar lo usan.'],
      ['Missing Anti-clickjacking Header. Alerta ZAP 10020, riesgo medio.', 'Las respuestas HTML del frontend no traían X-Frame-Options ni frame-ancestors. Tres instancias. Un sitio ajeno podía embeber la pantalla de agendar.', 'A05:2021 Security Misconfiguration.', 'La misma configuración envía X-Frame-Options: DENY junto con frame-ancestors \'none\'.'],
    ],
    [2200, 2680, 1758, 3000],
  ));
  add(parrafo('El baseline también marcó, en riesgo bajo y dentro del mismo A05, la versión de Nginx en la cabecera Server y la ausencia de X-Content-Type-Options. La corrección apaga server_tokens y agrega X-Content-Type-Options: nosniff, Referrer-Policy y Permissions-Policy. Esas dos no se cuentan como las vulnerabilidades exigidas; las exigidas son las dos de riesgo medio de la tabla.', { before: 160 }));
  add(parrafo('La corrección está en el archivo que Nginx carga al construir la imagen del frontend. Un baseline nuevo, con el compose ya reconstruido, es la comprobación operativa de que las alertas 10038 y 10020 desaparecen. El informe de octubre conserva la evidencia del hallazgo; esta sección conserva la corrección.'));

  add(titulo('8. Pirámide de pruebas', 1));
  add(parrafo('El 29 de noviembre de 2026 se ejecutó mvn test en backend, con el JDK 21 y el compilador en el release 17 del proyecto. Resultado: Tests run: 153, Failures: 0, Errors: 0, Skipped: 0. BUILD SUCCESS. La pirámide usa cuatro niveles distintos, no el mismo método con cuatro nombres.'));
  add(...figura(figs['10-piramide'], 520, 324, 'Figura 10. Pirámide de pruebas del backend.'));
  add(tabla(
    ['Nivel', 'Qué se ejecutó', 'Evidencia'],
    [
      ['Unitaria', 'Dominio y servicios con dobles. Incluye CitaTest (la justificación vacía y el plazo de un día) y GestionarCitaServiceTest.', '8 pruebas en CitaTest y 9 en GestionarCitaServiceTest, dentro de las 153, todas en verde.'],
      ['Integración', 'CitaPersistenciaIntegracionTest guarda una cita cancelada con @DataJpaTest y la vuelve a leer.', '1 prueba, 1,602 s, Failures: 0. La columna justificacion_cancelacion sobrevive el round-trip.'],
      ['Sistema', 'FlujoAgendamientoTest levanta la aplicación, crea usuario, horario y citas por HTTP y recorre RF1, RF2 y RF3, incluida la cancelación que libera la franja.', '7 pruebas en la clase, 24,88 s, Failures: 0. Seis describen el flujo del sistema; la séptima es la de aceptación.'],
      ['Aceptación', 'El método rf6CancelacionExigeJustificacionYDosDias expresa la historia: sin justificación responde 400, con la cita de mañana responde 409 CANCELACION_FUERA_DE_PLAZO, y con dos días o más deja la cita CANCELADA.', 'Forma parte de las 7 pruebas de FlujoAgendamientoTest. Failures: 0.'],
    ],
    [1400, 4200, 4038],
  ));
  add(parrafo('La base de la pirámide es ancha a propósito: la regla de los dos días se prueba en el objeto Cita sin subir el contexto de Spring. La prueba de sistema no repite esa tabla de decisión; comprueba que la regla sale por HTTP y que la franja se libera. El reporte anual tiene su prueba unitaria y su prueba de sistema en FlujoAgendamientoTest.', { before: 160 }));

  add(titulo('9. Diseño de CI/CD', 1));
  add(parrafo('El pipeline tiene tres responsabilidades y un solo disparador. Cada push y cada pull request integran el código y ejecutan las pruebas. Solo un push a main, con esas pruebas en verde, construye las imágenes y las publica. Si mvn test o ng build fallan, el despliegue no arranca.'));
  add(...figura(figs['09-cicd'], 620, 217, 'Figura 11. Etapas del pipeline.'));
  add(tabla(
    ['Etapa', 'Qué hace', 'Cuándo'],
    [
      ['Integración continua', 'GitHub Actions hace checkout en un runner de Ubuntu, instala Temurin 17 y Node 22, y compila backend y frontend.', 'Push y pull request.'],
      ['Pruebas automáticas', 'mvn -B test publica el resultado de JUnit. El frontend ejecuta ng build, que también es la compilación que atrapa una plantilla rota. Cuando exista la prueba de RF7, entra en el mismo job.', 'En el mismo workflow, antes de publicar.'],
      ['Despliegue continuo', 'Si la rama es main y los jobs anteriores pasaron, se construye la imagen del backend y se actualizan el servicio de la API, el estático del frontend y las variables del proveedor. Keycloak se redespliega solo si cambió el realm.', 'Push a main.'],
    ],
    [2000, 4838, 2800],
  ));
  add(parrafo('Los secretos (URL de la base, clave del cliente de Keycloak y token del proveedor) viven en los secretos del repositorio, no en el archivo del workflow. El archivo .github/workflows/ci.yml ejecuta las pruebas y construye la imagen del backend en main. La publicación en el proveedor gratuito es el paso que sigue, sin cambiar las dos primeras etapas.', { before: 160 }));

  add(titulo('10. Diseño del despliegue en la nube', 1));
  add(parrafo('El despliegue de producción repite los contenedores del compose y cambia el host. Se eligieron servicios con plan gratuito para no pedir tarjeta en la medida de lo posible. La URL pública se escribe en el repositorio cuando el despliegue quede hecho; inventarla aquí dejaría una dirección falsa.'));
  add(tabla(
    ['Pieza', 'Tecnología', 'Dónde corre', 'Notas'],
    [
      ['Frontend', 'Nginx con la build de Angular 19', 'Cloudflare Pages, o el contenedor del Dockerfile si el proveedor acepta el puerto 80', 'Las cabeceras de la sección 7 tienen que viajar con este servicio. Si se usa Pages, se copian a _headers.'],
      ['API', 'Imagen del Dockerfile de backend', 'Un servicio de contenedores del plan gratuito (Koyeb o el equivalente que no exija tarjeta al momento de desplegar)', 'Perfil docker. APP_SECURITY_PROVIDER=keycloak. El healthcheck ya consulta /actuator/health.'],
      ['Datos', 'PostgreSQL 16', 'Neon, plan gratuito', 'La URL JDBC sale de un secreto. ddl-auto=update conserva el esquema mientras no haya migraciones versionadas.'],
      ['Identidad', 'Keycloak 26 con importación del realm', 'Contenedor en el mismo proveedor de la API', 'El issuer público tiene que ser la URL que el navegador y la API reconocen. En local es http://localhost:8180.'],
    ],
    [1400, 2400, 3038, 2800],
  ));
  add(parrafo('En local no cambia el procedimiento: docker compose up --build -d levanta base, Keycloak, API y frontend. La nube no introduce un quinto sistema. Lo que cambia es el nombre DNS y el origen de las variables.', { before: 160 }));

  add(titulo('11. Monitoreo', 1));
  add(parrafo('Esta sección es opcional en el enunciado. Lo que ya está implementado se documenta; lo que falta no se presenta como si existiera.'));
  add(tabla(
    ['Esquema', 'Estado', 'Cómo funciona'],
    [
      ['Estado de salud del backend', 'Implementado', 'spring-boot-starter-actuator expone /actuator/health. SecurityConfig lo deja público. El healthcheck de compose exige la palabra UP antes de arrancar el frontend.'],
      ['Salud de la base y de Keycloak', 'Implementado en compose', 'Postgres usa pg_isready. Keycloak abre el puerto de salud 9000. Compose no marca el backend como listo hasta que ambos responden.'],
      ['Logs', 'Implementado de forma local', 'Spring escribe en la salida estándar del contenedor. docker logs piedraazul-backend es el monitoreo actual. No hay un agregador central.'],
      ['Login centralizado', 'Diseñado, no desplegado', 'Keycloak ya es el punto único de autenticación. Un log central (el del proveedor de contenedores, sin montar un stack de pago) recogería esos eventos y los de la API en el mismo lugar cuando el despliegue de la sección 10 exista.'],
    ],
    [2200, 1800, 5638],
  ));

  add(titulo('12. Repositorio', 1));
  add(parrafo('El código, las pruebas y este diseño viven en el repositorio Git del equipo:'));
  add(centro('https://github.com/jaimecharfuelan-pixel/Piedra-Azul', { bold: true, after: 160 }));
  add(parrafo('La rama de trabajo es main. Andrés Obando integra la cancelación RF6, la API del reporte y el pipeline. Juan Esteban Moscoso integra la pantalla del gráfico y el despliegue en la nube. El documento no reemplaza ese historial.'));

  add(titulo('13. Trazabilidad del tercer corte', 1));
  add(tabla(
    ['Entregable del enunciado', 'Dónde queda'],
    [
      ['RF6, cancelación con dos días y justificación', 'Dominio Cita, caso de uso, PUT /api/citas/{id}/cancelacion, columna justificacion_cancelacion, pantallas Agenda y Agendar, pruebas de la sección 8.'],
      ['RF7, reporte por mes, médico y año', 'GET /api/citas/reporte ya devuelve los doce meses por médico. La pantalla del gráfico es la parte que sigue.'],
      ['JWT con Keycloak', 'Contenedor Keycloak, SecurityConfig y el flujo de login ya operativos desde el segundo corte.'],
      ['OWASP ZAP, dos vulnerabilidades y corrección', 'Sección 7. Evidencia del 11 de octubre de 2026 y corrección en frontend/nginx.conf.'],
      ['Pirámide con integración, sistema y aceptación', 'Sección 8. Ejecución del 29 de noviembre de 2026, 153 pruebas en verde.'],
      ['CI/CD y nube', 'El workflow está en .github/workflows/ci.yml. La sección 10 describe el proveedor; la URL pública se escribe cuando el despliegue quede hecho.'],
      ['Salud del backend', 'Sección 11. /actuator/health y el healthcheck de compose.'],
    ],
    [3200, 6438],
  ));
  add(parrafo('Revisión de cierre: las figuras tienen leyenda y tipo de elemento, no hay marcadores sin completar y no se pegó código fuente de diagramas. Las capturas de Jira o Trello se producen con la guía de esta carpeta si se quieren añadir encima de la figura 1.', { before: 200 }));

  return bloques;
}

function estilos() {
  const base = (id, name, size, bold, before, after, outline) => ({
    id,
    name,
    basedOn: 'Normal',
    next: 'Normal',
    quickStyle: true,
    run: { font: FONT, size, bold, color: bold ? NAVY : '222222' },
    paragraph: { spacing: { before, after, line: 360 }, outlineLevel: outline },
  });
  return {
    default: {
      document: {
        styles: [{ id: 'Normal', run: { font: FONT, size: 24 } }],
      },
    },
    paragraphStyles: [
      base('Heading1', 'Heading 1', 32, true, 360, 160, 0),
      base('Heading2', 'Heading 2', 28, true, 280, 120, 1),
      base('Heading3', 'Heading 3', 24, true, 200, 80, 2),
    ],
  };
}

function pie() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        run('Piedra Azul · Documento de arquitectura · Tercer corte · Página ', { size: 9, color: '666666' }),
        new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: '666666' }),
      ],
    })],
  });
}

function encabezado() {
  return new Header({
    children: [new Paragraph({
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: NAVY, space: 4 } },
      spacing: { after: 120 },
      children: [run('Universidad del Cauca · Ingeniería de Software III · Piedra Azul', { size: 9, color: NAVY })],
    })],
  });
}

function guia() {
  const pasos = [
    ['Crear el proyecto', 'En Jira, crea un proyecto Kanban llamado Piedra Azul. En Trello, crea un tablero con el mismo nombre. Invita a Andrés Obando, Juan Esteban Moscoso, Jaime Andrés Charfuelan Sarria y Daniel Vidal.'],
    ['Columnas', 'Usa tres columnas por sprint, o un solo tablero con las columnas Por hacer, En curso y Hecho y etiquetas Sprint 1, Sprint 2 y Sprint 3. No mezcles historias de cortes distintos sin etiqueta.'],
    ['Tarjetas del sprint 1', 'Crea tarjetas para RF1 listado por médico y fecha, RF2 agendamiento web, RF3 configuración de disponibilidad, prototipo de esas tres pantallas y pruebas unitarias del dominio. Márcalas Hecho. La fecha del historial es 26 a 28 de septiembre de 2026.'],
    ['Tarjetas del sprint 2', 'Crea tarjetas para RF4 exportar CSV, RF5 consulta por cédula, reagendamiento, Keycloak JWT, informe OWASP ZAP y diagramas SAD. Márcalas Hecho. La fecha del historial es 9 a 13 de octubre de 2026.'],
    ['Tarjetas del sprint 3', 'Crea RF6 cancelación con dos días y justificación (Hecho, Andrés Obando), corrección de cabeceras CSP y clickjacking (Hecho, Andrés Obando), API del reporte anual y workflow de GitHub Actions (Hecho, Andrés Obando), pantalla del gráfico RF7 (Por hacer, Juan Esteban Moscoso) y despliegue en la nube (Por hacer, Juan Esteban Moscoso).'],
    ['Criterios en la tarjeta', 'En cada tarjeta pega el criterio de aceptación de la sección 2 del documento de arquitectura. En RF6 escribe: sin justificación se rechaza; con menos de dos días se rechaza; con dos días o más queda CANCELADA y la franja se libera.'],
    ['Captura legible', 'Amplía el navegador al 100 por ciento. Muestra el nombre del tablero, las columnas y el texto de las tarjetas sin recortar. Toma una captura por sprint, no una sola imagen diminuta de los tres. Formato PNG.'],
    ['Insertar en el documento', 'Sustituye la figura 1 del documento de arquitectura por esas tres capturas, con pie de figura. No dejes un recuadro vacío ni el texto de una plantilla. Si una tarjeta no se lee al imprimir, acércala y vuelve a capturar.'],
    ['Comprobar antes de entregar', 'Abre el PDF o el Word exportado, no el editor. Si una captura se ve borrosa, repítela. El docente penaliza la captura ilegible y el marcador sin completar.'],
  ];
  return [
    titulo('Guía para la planificación en Jira o Trello', 1),
    parrafo('Esta guía existe porque el tablero de la herramienta no estaba disponible al cerrar el documento de arquitectura. El documento ya trae la planificación reconstruida con el historial de Git. Si la entrega exige la captura de Jira o de Trello, sigue estos pasos y sustituye la figura 1.'),
    ...pasos.flatMap(([nombre, detalle], indice) => [
      titulo(`${indice + 1}. ${nombre}`, 2),
      parrafo(detalle),
    ]),
    titulo('Tarjetas mínimas del sprint 3', 2),
    tabla(
      ['Tarjeta', 'Estado al 29 de noviembre de 2026', 'Responsable'],
      [
        ['RF6. Cancelar con justificación y dos días', 'Hecho', 'Andrés Obando'],
        ['Corregir CSP y anti-clickjacking en Nginx', 'Hecho', 'Andrés Obando'],
        ['RF7. API del reporte anual', 'Hecho', 'Andrés Obando'],
        ['GitHub Actions: pruebas y build', 'Hecho', 'Andrés Obando'],
        ['RF7. Pantalla del gráfico', 'Por hacer', 'Juan Esteban Moscoso'],
        ['Publicar frontend, API, Postgres y Keycloak', 'Por hacer', 'Juan Esteban Moscoso'],
      ],
      [4200, 2800, 2638],
    ),
  ];
}

function seccion(children, primera = false) {
  return {
    properties: {
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
      },
      titlePage: primera,
    },
    headers: {
      first: new Header({ children: [new Paragraph('')] }),
      default: encabezado(),
    },
    footers: {
      first: new Footer({ children: [new Paragraph('')] }),
      default: pie(),
    },
    children,
  };
}

const figs = renderFiguras(figurasDir);
const arquitectura = new Document({
  styles: estilos(),
  sections: [
    seccion(portada(), true),
    seccion(cuerpo(figs)),
  ],
});
const guiaDoc = new Document({
  styles: estilos(),
  sections: [seccion(guia())],
});

const docArquitectura = path.join(salida, 'Documento-de-arquitectura-tercer-corte.docx');
const docGuia = path.join(salida, 'Guia-planificacion-Jira-o-Trello.docx');
fs.writeFileSync(docArquitectura, await Packer.toBuffer(arquitectura));
fs.writeFileSync(docGuia, await Packer.toBuffer(guiaDoc));
console.log(docArquitectura);
console.log(docGuia);
