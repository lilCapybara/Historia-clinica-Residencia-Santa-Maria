# esm-user-admin-app — Residencia Santa María

Módulo O3 para administrar usuarios sin pasar por la interfaz legacy de OpenMRS (RF01).

- **Listado** de usuarios con búsqueda por nombre, usuario o rol.
- **Alta**: crea la persona, el usuario con sus roles y, opcionalmente, la cuenta de
  proveedor (sin proveedor el usuario no puede registrar evoluciones ni otros encuentros).
- **Edición**: cambiar los roles asignados y la contraseña.

Se accede desde *System Administration → Gestionar usuarios*, o directo en
`/openmrs/spa/user-administration`. La página y el acceso requieren el privilegio `Edit Users`.

Usa solo la API REST de OpenMRS (`/user`, `/role`, `/provider`, `/password`); no necesita módulos backend.

## Configuración

| Clave | Default | Descripción |
|---|---|---|
| `hiddenRoles` | `["Anonymous", "Authenticated"]` | Roles que no se ofrecen para asignar |
| `createProviderByDefault` | `true` | Si el alta marca por defecto "crear cuenta de proveedor" |

## Desarrollo

Compila contra `@openmrs/esm-framework` 10.x, la misma línea que trae la imagen
`openmrs-reference-application-3-frontend:3.7.x`.

    corepack yarn install
    corepack yarn start --backend http://localhost/   # desarrollo contra el OpenMRS local
    corepack yarn build                               # genera dist/

## Publicar en la residencia

1. Subir la versión en `package.json` (si no, los navegadores siguen usando el JS viejo).
2. `corepack yarn build`.
3. Copiar `dist/` a `OpenMRS/frontend/custom-modules/esm-user-admin-app/` (ver
   `frontend/custom-modules/README.md`) y poner la misma versión en su `module.json`.
4. Reconstruir el frontend: `docker compose build frontend` + `docker compose up -d --force-recreate frontend`.
