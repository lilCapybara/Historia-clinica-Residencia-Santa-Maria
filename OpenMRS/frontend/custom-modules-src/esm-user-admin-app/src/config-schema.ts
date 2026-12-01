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
  recordPrivilegePrefix: {
    _type: Type.String,
    _default: 'Registrar: ',
    _description:
      'Prefijo de los privilegios que habilitan un tipo de registro. Los tipos de encuentro cuyo privilegio de edición empieza así aparecen en "Tipos de registro".',
  },
  baseRoleUuid: {
    _type: Type.String,
    _default: '06df889d-02a4-4c8e-af12-10deedaebe6b',
    _description:
      'Rol que heredan los roles creados desde "Tipos de registro" (acceso básico a la historia clínica). Vacío para no heredar ninguno.',
  },
};

export type Config = {
  hiddenRoles: Array<string>;
  createProviderByDefault: boolean;
  recordPrivilegePrefix: string;
  baseRoleUuid: string;
};
