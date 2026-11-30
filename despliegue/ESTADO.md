# Despliegue en la nube

No hay URL pública. No se inventó ninguna.

Se intentó publicar el stack que pide la sección 10 del documento del tercer corte:

- frontend Angular servido con las cabeceras de `frontend/nginx.conf`
- API con la imagen de `backend/Dockerfile`, perfil `docker` y `APP_SECURITY_PROVIDER=keycloak`
- PostgreSQL en Neon, plan gratuito, con la URL solo por variable de entorno
- Keycloak con `keycloak/realm-piedraazul.json` y un issuer público

En esta máquina no hay sesión ni CLI de Neon, Render, Railway ni Fly (`neon`, `render`, `railway` y `fly` no están instalados). `gh` tampoco está, así que no se pudieron cargar secretos en GitHub Actions. Docker sí está, y sirve para el compose local, no para una URL en internet.

Esos proveedores piden una cuenta del equipo. Varios exigen tarjeta aunque el plan se anuncie como gratuito. No se creó una cuenta ni se simula un despliegue.

El job `publicar` de `.github/workflows/ci.yml` sigue construyendo la imagen del backend en `main` y no la sube a ningún registro, porque no hay secretos.

Para publicar de verdad hace falta, como mínimo:

1. Una base en Neon y su `DATABASE_URL`.
2. Un host con URL pública para Keycloak, y el mismo issuer en el navegador y en la API.
3. Un host para la API (`APP_SECURITY_PROVIDER=keycloak`) y otro, o el mismo Nginx, para el frontend, conservando las cabeceras de `nginx.conf`.
