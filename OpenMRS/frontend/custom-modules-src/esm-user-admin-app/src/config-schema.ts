import { Type } from '@openmrs/esm-framework';

export const configSchema = {
  hiddenRoles: {
    _type: Type.Array,
    _default: ['Anonymous', 'Authenticated'],
    _description:
      'Roles que no se ofrecen para asignar. Anonymous y Authenticated los tiene todo usuario automáticamente.',
    _elements: {
      _type: Type.String,
    },
  },
  createProviderByDefault: {
    _type: Type.Boolean,
    _default: true,
    _description:
      'Si el formulario de alta marca por defecto "crear cuenta de proveedor". Sin proveedor, el usuario no puede registrar encuentros (evoluciones, signos vitales, etc.).',
  },
};

export type Config = {
  hiddenRoles: Array<string>;
  createProviderByDefault: boolean;
};
