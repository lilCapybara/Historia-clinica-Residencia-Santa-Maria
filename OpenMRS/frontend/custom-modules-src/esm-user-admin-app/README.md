# esm-user-admin-app — Residencia Santa María

Módulo O3 para administrar usuarios sin pasar por la interfaz legacy de OpenMRS (RF01).

- **Listado** de usuarios con búsqueda por nombre, usuario o rol.
- **Alta**: crea la persona, el usuario con sus roles y, opcionalmente, la cuenta de
  proveedor (sin proveedor el usuario no puede registrar evoluciones ni otros encuentros).
- **Edición**: cambiar los roles asignados y la contraseña.

- **Tipos de registro** (`/user-administration/record-types`): el administrador define qué
  registra cada profesional. Por ejemplo, "Taller de música" con los campos Título, Actividad
  realizada y Observaciones. Después asigna el rol del mismo nombre al usuario.

Se accede desde *System Administration → Gestionar usuarios*, o directo en
`/openmrs/spa/user-administration`. La página y el acceso requieren el privilegio `Edit Users`.

Usa solo la API de OpenMRS; no necesita módulos backend.

## Tipos de registro: qué crea

Al guardar un tipo de registro llamado `X`, la pantalla crea:

1. Un concepto de texto, número o fecha por cada campo (`X - <campo>`).
2. El privilegio `Registrar: X`.
3. El tipo de encuentro `X`, con `Registrar: X` como privilegio de edición. El REST de OpenMRS no
   deja asignar ese privilegio, así que este paso usa el formulario de la UI legacy
   (`/admin/encounters/encounterType.form`) con el token de CSRFGuard.
4. El formulario O3 `X` (JSON de Ampath subido a `/clobdata`).
5. Opcionalmente, el rol `X`, que hereda `Profesional: acceso basico` (`baseRoleUuid`), y el
   privilegio para otros roles existentes (ej. Enfermeria).

O3 muestra un formulario solo a quien tiene el privilegio de edición de su tipo de encuentro.
Cada paso reutiliza lo que ya existe, así que si algo falla a mitad de camino se puede volver a
guardar el mismo nombre. *Desactivar* retira el formulario y el tipo de encuentro; lo ya registrado
se conserva.

Hace falta un usuario con todos los permisos de metadatos (en la práctica, el administrador).
Guardar tarda unos 30 segundos. Para registrar en la historia clínica, el usuario necesita
además una cuenta de proveedor (la ofrece el alta de usuarios).

Los tipos que vienen en `distro/configuration` (Evolución de enfermería, Taller de música) también
aparecen en el listado, porque siguen la misma convención `Registrar: ...`.

## Configuración

| Clave | Default | Descripción |
|---|---|---|
| `hiddenRoles` | `["Anonymous", "Authenticated"]` | Roles que no se ofrecen para asignar |
| `createProviderByDefault` | `true` | Si el alta marca por defecto "crear cuenta de proveedor" |
| `recordPrivilegePrefix` | `"Registrar: "` | Prefijo de los privilegios que identifican un tipo de registro |
| `baseRoleUuid` | `06df889d-…` (Profesional: acceso basico) | Rol que heredan los roles creados desde Tipos de registro |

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
