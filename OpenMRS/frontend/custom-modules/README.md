# Módulos frontend propios

Módulos O3 de la residencia que no están en npm. `add-custom-modules.js` los agrega
al SPA durante el build de la imagen del frontend.

Cada carpeta tiene el contenido de `dist/` del módulo compilado más un `module.json`.

## Actualizar un módulo (ej. protocolos)

    cd C:\Users\sebas\IdeaProjects\openmrs-esm-protocols-frontend-app
    corepack yarn build
    # borrar todo menos module.json y copiar el dist nuevo:
    Get-ChildItem "..\PPS Residencia Santa Maria\OpenMRS\frontend\custom-modules\esm-protocolos-app" -Exclude module.json | Remove-Item -Recurse -Force
    Copy-Item dist\* "..\PPS Residencia Santa Maria\OpenMRS\frontend\custom-modules\esm-protocolos-app" -Recurse

Si cambia la versión en package.json, actualizarla también en module.json.

**Subir la versión en cada actualización.** nginx sirve los módulos con caché de un año, y la
versión forma parte de la URL (`<carpeta>-<version>/`). Si se recompila sin cambiarla, los
navegadores siguen usando el JS viejo.

Repo del código fuente: https://github.com/lilCapybara/openmrs-esm-protocols-frontend-app

## Actualizar el módulo de inventario (stock)

    cd C:\Users\sebas\IdeaProjects\openmrs-esm-stock-items-app
    yarn build
    Get-ChildItem "..\PPS Residencia Santa Maria\OpenMRS\frontend\custom-modules\esm-stock-items-app" -Exclude module.json | Remove-Item -Recurse -Force
    Copy-Item dist\* "..\PPS Residencia Santa Maria\OpenMRS\frontend\custom-modules\esm-stock-items-app" -Recurse

Repo del código fuente: https://github.com/lilCapybara/openmrs-esm-stock-items-app

## Actualizar el módulo de administración de usuarios

El código fuente está en este mismo repo, en `frontend/custom-modules-src/esm-user-admin-app/`.

    cd OpenMRS\frontend\custom-modules-src\esm-user-admin-app
    corepack yarn install   # solo la primera vez
    corepack yarn build
    Get-ChildItem "..\..\custom-modules\esm-user-admin-app" -Exclude module.json | Remove-Item -Recurse -Force
    Copy-Item dist\* "..\..\custom-modules\esm-user-admin-app" -Recurse

Antes de compilar, subir la versión en package.json y después actualizarla en module.json.

## Reemplazar un módulo oficial (patient registration)

Si el `name` de `module.json` coincide con un módulo que ya trae la imagen oficial,
`add-custom-modules.js` pisa su entrada en `importmap.json` y `routes.registry.json`,
así que el SPA carga la versión propia en lugar de la oficial.

`esm-patient-registration-app` es el `@openmrs/esm-patient-registration-app` oficial
(tag `v11.1.0` de openmrs-esm-patient-management) con un único cambio: los privilegios
`add-patient` / `edit-patient` en `src/routes.json`. Ese cambio está guardado en
`frontend/patches/esm-patient-registration-app.patch`. Para recompilarlo (fuera de este repo):

    git -c core.longpaths=true clone --depth 1 --branch v11.1.0 https://github.com/openmrs/openmrs-esm-patient-management.git
    cd openmrs-esm-patient-management
    git apply <ruta a este repo>\OpenMRS\frontend\patches\esm-patient-registration-app.patch
    corepack yarn install
    cd packages\esm-patient-registration-app
    corepack yarn build
    Get-ChildItem "<ruta a este repo>\OpenMRS\frontend\custom-modules\esm-patient-registration-app" -Exclude module.json | Remove-Item -Recurse -Force
    Copy-Item dist\* "<ruta a este repo>\OpenMRS\frontend\custom-modules\esm-patient-registration-app" -Recurse

`core.longpaths` hace falta en Windows: algunos archivos del repo superan el límite de 260 caracteres.
