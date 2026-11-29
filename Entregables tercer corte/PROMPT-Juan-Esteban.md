# Prompt para Juan Esteban — mitad restante del tercer corte

Copia este texto completo en un chat nuevo de Cursor, con el proyecto Piedra Azul abierto en `Piedra-Azul` (el repo `https://github.com/jaimecharfuelan-pixel/Piedra-Azul`, rama `main`).

---

Eres el desarrollador de la mitad restante del tercer corte de Piedra Azul (Ingeniería de Software III, Unicauca, 2026-2). Tu compañero Andrés Obando (git `PiPeSiTo21`, `andresfobando@unicauca.edu.co`) ya implementó y va a commitear la otra mitad. Tú eres Juan Esteban Moscoso (`juanmoscoso3`, `juanmoscoso@unicauca.edu.co`). Trabaja solo lo que esta lista dice. No reescribas RF6 ni las cabeceras de Nginx. Haz commits en git con TU identidad ya configurada en la máquina; no cambies `git config`. Mensajes en español, concretos, uno por bloque lógico.

## Qué ya está hecho (no lo toques salvo para enganchar RF7)

Monolito modular Spring Boot 3.4 / Java 17 en `backend`, Angular 19 en `frontend`, Keycloak 26 y PostgreSQL 16 en `docker-compose.yml`.

Historias ya operativas: RF1 listado por médico y fecha, RF2 agendar, RF3 configuración de disponibilidad, RF4 CSV, RF5 citas por cédula, reagendar, marcar atendida, JWT con Keycloak (`SecurityConfig`, realm en `keycloak/`).

RF6, hecho en este corte:

- `Cita.cancelar(String justificacion, LocalDate hoy)` exige texto no vacío (máximo 500) y que la fecha de la cita sea al menos `hoy + 2` días. Códigos: `CANCELACION_SIN_JUSTIFICACION`, `CANCELACION_JUSTIFICACION_LARGA`, `CANCELACION_FUERA_DE_PLAZO` (este último responde 409; está en `NucleoExceptionHandler.CONFLICTO`).
- `PUT /api/citas/{id}/cancelacion` recibe `CancelarCitaCommand` con `justificacion`.
- Columna `citas.justificacion_cancelacion`. El DTO trae `justificacionCancelacion`.
- Pantallas `agenda` y `agendar` piden la justificación antes de llamar al caso de uso.
- Pruebas: `CitaTest`, `GestionarCitaServiceTest`, `CitaPersistenciaIntegracionTest` (`@DataJpaTest`) y `FlujoAgendamientoTest.rf6CancelacionExigeJustificacionYDosDias`.
- `mvn test` quedó en 153 pruebas, 0 fallos.
- OWASP: `frontend/nginx.conf` ya envía CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y `server_tokens off`. No lo reviertas. El informe del hallazgo (11 oct 2026, alertas ZAP 10038 y 10020, A05) está en `seguridad-owasp/` y redactado dentro de `Entregables tercer corte/Documento-de-arquitectura-tercer-corte.docx`.

Estilo que debes copiar: paquetes `dominio` / `aplicacion/puertos` / `aplicacion/servicio` / `infraestructura`. El controlador no contiene la regla. Los módulos se hablan por fachada (`CitasModuleFacade`, `DisponibilidadModuleFacade`, `PersonasModuleFacade`). En Angular: puerto, caso de uso, adaptador HTTP, página. Errores de dominio nuevos se agregan en `frontend/src/app/infrastructure/http/error-dominio.mapper.ts`.

Arranque local: `docker compose up --build -d`. Usuarios demo, clave `demo1234`: `admin`, `agendador`, `ana.medico`, `carlos.medico`, `juan.paciente`, `maria.paciente`. API `http://localhost:8080`, frontend `http://localhost:4200`, Keycloak `http://localhost:8180`.

## Lo que tienes que implementar

### 1. RF7 — reporte gráfico de citas por mes y por médico, filtrado por año

Historia: como médico/terapista quiero ver la cantidad de citas por mes y por médico para un año elegido.

Backend, mismo estilo hexagonal:

- Caso de uso nuevo, por ejemplo `GenerarReporteCitasUseCase` / `GenerarReporteCitasService`, dentro del módulo citas.
- Consulta en el repositorio (método en `CitaRepository` y en `SpringDataCitaJpaRepository`) que agrupe por médico y por mes las citas cuya `fecha` cae en el año pedido. Cuenta todas las citas de ese año (programadas, atendidas y canceladas) y devuelve también el desglose por estado si te queda natural; el gráfico principal es la cantidad total.
- Incluye los doce meses. Si un médico no tiene citas en un mes, ese mes va en 0. No omitas el mes.
- Endpoint `GET /api/citas/reporte?anio=2026`. Valida el año (por ejemplo 2000–2100). Respuesta JSON estable, con nombres de médico resueltos por `CatalogoMedicosPort` (no consultes el repositorio de personas desde citas).
- Seguridad en `SecurityConfig`: `MEDICO` y `ADMINISTRADOR`. Un médico ve el reporte de todos los médicos del año (la historia pide comparar por médico). No abras el endpoint a anónimo.
- Prueba unitaria del servicio con un repositorio doble: un año con citas en marzo y ninguna en enero produce 0 en enero y el conteo correcto en marzo.
- Prueba de sistema o de aceptación en la línea de `FlujoAgendamientoTest`: crea dos citas en meses distintos del mismo año, llama al endpoint con JWT y comprueba las cantidades. Puede vivir en esa clase o en una clase nueva `@SpringBootTest` + `@AutoConfigureMockMvc` con `app.seed.enabled=false`.

Frontend:

- Ruta nueva, por ejemplo `/reporte`, visible para médico y administrador (`rolGuard`, igual que las otras rutas de `app.routes.ts`). Enlázala desde el panel del médico y del administrador.
- Pantalla con un selector de año (por defecto el año actual) y un gráfico de barras agrupadas: eje X los doce meses, una serie por médico, eje Y la cantidad. No hay librería de gráficos en `package.json`. Usa una dependencia liviana y mantenida, o SVG propio si queda legible. No pegues un canvas ilegible.
- Estados de carga, vacío y error con los mismos átomos (`ui-spinner`, `ui-alert`, `ui-empty-state`).
- El caso de uso Angular llama al puerto; el adaptador HTTP arma la URL. No pongas `HttpClient` en la página.

### 2. CI/CD

El documento de arquitectura (sección 9) ya fija el diseño. El workflow debe coincidir con esa sección, no inventar otro flujo.

Crea `.github/workflows/ci.yml`:

- Disparo: `push` y `pull_request`.
- Job backend: Ubuntu, Temurin 17, `mvn -B test` en `backend`.
- Job frontend: Ubuntu, Node 22, `npm ci` y `npx ng build` en `frontend`.
- Job de despliegue: solo si la rama es `main` y los dos jobs anteriores pasaron. Construye la imagen del backend con el `Dockerfile` existente. El paso que publica en el proveedor puede quedar preparado con secretos (`NEON_DATABASE_URL`, token del proveedor, issuer de Keycloak) y un comentario corto de qué variable falta. No subas contraseñas al repositorio. No uses `--no-verify`.

### 3. Despliegue en la nube

Sigue la sección 10 del documento de arquitectura:

- Frontend: build de Angular detrás de las mismas cabeceras de `nginx.conf` (si el destino es Cloudflare Pages, copia esas cabeceras a `_headers`; si es el contenedor, el `nginx.conf` actual ya basta).
- API: imagen del `Dockerfile` de `backend`, perfil `docker`, `APP_SECURITY_PROVIDER=keycloak`.
- Postgres: Neon plan gratuito. La URL solo por variable de entorno.
- Keycloak: contenedor con el realm `keycloak/realm-piedraazul.json`. El issuer público tiene que ser la URL que el navegador y la API van a usar.

Cuando quede publicado, agrega la URL real al documento de arquitectura, en la sección 12, en una frase. No inventes la URL antes de tenerla. Si el proveedor gratuito pide tarjeta y no puedes crear la cuenta, deja el workflow de integración y pruebas funcionando, documenta en el commit qué proveedor intentaste y qué bloqueó el alta, y no simules un despliegue.

### 4. Qué no hace falta rehacer

No reescribas el documento entero. No muevas RF6. No quites las pruebas que ya pasan. No pegues código PlantUML en el Word. Si cambias el contrato del reporte respecto a lo descrito arriba, actualiza la historia RF7 del Word para que el criterio de aceptación siga siendo verdad.

## Definición de terminado

- `mvn test` en verde, incluyendo la prueba nueva de RF7.
- `npx ng build` en verde.
- Un médico, con `ana.medico` / `demo1234`, abre el reporte, cambia el año y ve los doce meses.
- El workflow de GitHub existe y el job de pruebas no despliega en un pull request.
- Commits tuyos, con mensajes que digan por qué (reporte, pipeline, despliegue), no un único commit gigante llamado "cambios".

El documento para el docente ya está en `Entregables tercer corte/Documento-de-arquitectura-tercer-corte.docx`. La guía para capturar Jira o Trello está al lado, `Guia-planificacion-Jira-o-Trello.docx`. Esas capturas las puede tomar cualquiera de los dos; no bloquean tu código.
