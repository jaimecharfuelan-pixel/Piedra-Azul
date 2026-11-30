# Prompt para Juan Esteban — mitad restante del tercer corte

Copia este texto completo en un chat nuevo de Cursor, con el proyecto Piedra Azul abierto en la carpeta `Piedra-Azul` (repo `https://github.com/jaimecharfuelan-pixel/Piedra-Azul`, rama `main`). Antes de empezar haz `git pull` para traer los commits de Andrés Obando.

---

Eres Juan Esteban Moscoso (`juanmoscoso3`, `juanmoscoso@unicauca.edu.co`). Tu compañero Andrés Obando (`PiPeSiTo21`, `andresfobando@unicauca.edu.co`) ya hizo la otra mitad del desarrollo del tercer corte. Tú haces solo lo de esta lista. No reescribas su código, no cambies `git config` y no le pidas al agente que haga el commit por ti: los commits tienen que salir de tu máquina, con tu usuario, en español y separados por tema.

## Reparto

- Andrés: RF6 (cancelar con justificación y dos días), cabeceras OWASP en Nginx, API del reporte RF7 y el workflow de GitHub Actions.
- Tú: la pantalla del reporte gráfico y el despliegue en la nube.

## Qué ya está y no debes rehacer

Stack: Spring Boot 3.4 / Java 17, Angular 19, Keycloak 26, PostgreSQL 16. Se levanta con `docker compose up --build -d`. Usuarios demo, clave `demo1234`: `admin`, `agendador`, `ana.medico`, `carlos.medico`, `juan.paciente`, `maria.paciente`. API `http://localhost:8080`, frontend `http://localhost:4200`, Keycloak `http://localhost:8180`.

RF6 ya cancela con `PUT /api/citas/{id}/cancelacion` y cuerpo `{ "justificacion": "..." }`. Sin texto responde 400. Con menos de dos días responde 409 `CANCELACION_FUERA_DE_PLAZO`.

El reporte ya existe en el backend. No crees otro endpoint.

`GET /api/citas/reporte?anio=2026`

- Roles: `MEDICO` y `ADMINISTRADOR`. Un paciente recibe 403. Sin token, 401.
- Año fuera de 2000–2100: 400, código `ANIO_REPORTE_INVALIDO`.
- Respuesta:

```json
{
  "anio": 2026,
  "medicos": [
    {
      "medicoId": 1,
      "medicoNombre": "Ana",
      "cantidadesPorMes": [0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      "total": 4
    }
  ]
}
```

`cantidadesPorMes` siempre tiene 12 números. El índice 0 es enero. Un mes sin citas vale 0. Si nadie tuvo citas ese año, `medicos` llega vacío. Los nombres ya vienen resueltos. Cuenta programadas, atendidas y canceladas juntas.

Pruebas que ya pasan y no debes romper: `GenerarReporteCitasServiceTest` y `FlujoAgendamientoTest.rf7ReporteCuentaCitasPorMes`. `mvn test` tiene que seguir en verde.

El pipeline está en `.github/workflows/ci.yml`. En cada push y pull request corre `mvn test` y `ng build`. En `main`, si eso pasa, construye la imagen Docker del backend. No borres esos jobs. Si el despliegue necesita un paso, agrégalo al job `publicar`, después del build, usando secretos de GitHub. No pongas contraseñas en el archivo.

OWASP: `frontend/nginx.conf` ya envía CSP, `X-Frame-Options: DENY` y el resto de cabeceras. No las quites. Si publicas el frontend como archivos estáticos, copia esas mismas cabeceras.

Estilo del frontend: puerto, caso de uso, adaptador HTTP, página. La página no usa `HttpClient` directo. Los textos de error van en `frontend/src/app/infrastructure/http/error-dominio.mapper.ts`. Agrega ahí `ANIO_REPORTE_INVALIDO`.

## 1. Pantalla del reporte

- Ruta `/reporte`, título claro, `authGuard` y `accionGuard`.
- En `frontend/src/app/domain/auth/permisos.ts` suma la acción `'reporte'` al tipo `AccionUi` y concédesela solo a `ADMINISTRADOR` y `MEDICO`.
- En `app.routes.ts` registra la ruta con `data: { accion: 'reporte' }`.
- En el catálogo de `panel.page.ts` agrega la tarjeta, con ruta `/reporte`, visible en el panel del médico y del administrador.
- La pantalla tiene un selector de año (por defecto el año actual) y un gráfico de barras agrupadas: eje X los doce meses, una serie por médico, eje Y la cantidad. No hay librería de gráficos en `package.json`. Usa SVG propio o una dependencia liviana. Tiene que leerse: meses, nombres y cantidades.
- Estados de carga, vacío y error con `ui-spinner`, `ui-empty-state` y `ui-alert`, igual que la agenda.
- Al cambiar el año se vuelve a consultar el mismo endpoint. No calcules los meses en el navegador: pinta lo que devuelve la API.

Comprueba con `ana.medico` / `demo1234`: entra al reporte, ve los doce meses y al cambiar el año la gráfica cambia. `npx ng build` tiene que pasar.

## 2. Despliegue en la nube

Sigue la sección 10 del documento `Entregables tercer corte/Documento-de-arquitectura-tercer-corte.docx`:

- Frontend: build de Angular, con las mismas cabeceras de `nginx.conf`.
- API: imagen del `Dockerfile` de `backend`, perfil `docker`, `APP_SECURITY_PROVIDER=keycloak`.
- Postgres: Neon, plan gratuito. La URL solo por variable de entorno.
- Keycloak: contenedor con `keycloak/realm-piedraazul.json`. El issuer público tiene que ser la URL que van a usar el navegador y la API.

Cuando esté publicado, escribe la URL real en la sección 12 de ese documento, en una frase. No inventes la dirección. Si el proveedor pide tarjeta y no puedes crear la cuenta, no simules el despliegue: deja constancia en tu commit de qué proveedor intentaste y qué te bloqueó. El workflow de pruebas ya funciona sin esa cuenta.

## Commits

Dos commits tuyos, como mínimo:

1. La pantalla del reporte.
2. El despliegue, o la constancia de por qué el proveedor no dejó publicar.

No un solo commit llamado "cambios". No incluyas `node_modules`.
