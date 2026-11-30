/**
 * Módulo de administración de usuarios de la Residencia Santa María.
 * Permite crear cuentas (persona + usuario + proveedor) y asignarles roles
 * sin pasar por la interfaz legacy de OpenMRS.
 */
import { defineConfigSchema, getAsyncLifecycle } from '@openmrs/esm-framework';
import { configSchema } from './config-schema';

const moduleName = '@residencia/esm-user-admin-app';

const options = {
  featureName: 'user-administration',
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

export const root = getAsyncLifecycle(() => import('./root.component'), options);

export const userAdminCardLink = getAsyncLifecycle(
  () => import('./user-admin-card-link/user-admin-card-link.component'),
  options,
);
