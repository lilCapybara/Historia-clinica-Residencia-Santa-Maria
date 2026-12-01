import useSWR from 'swr';
import { openmrsFetch, restBaseUrl, useConfig, type FetchResponse } from '@openmrs/esm-framework';
import type { Config } from '../config-schema';

/**
 * Un "tipo de registro" es lo que un profesional completa en la historia clínica (ej. "Taller de música").
 * En OpenMRS se arma con:
 *  - un concepto por cada campo,
 *  - un privilegio "Registrar: <nombre>",
 *  - un tipo de encuentro cuyo privilegio de edición es ese privilegio,
 *  - un formulario O3 (JSON de Ampath) asociado al tipo de encuentro,
 *  - opcionalmente, un rol con el mismo nombre que hereda el rol base.
 * La app de formularios de O3 solo muestra un formulario a quien tiene el privilegio de edición
 * de su tipo de encuentro, así que asignar el rol (o el privilegio) decide quién lo ve.
 */

export type FieldType = 'text' | 'textarea' | 'number' | 'date';

export interface RecordField {
  label: string;
  type: FieldType;
  required: boolean;
}

export interface NewRecordType {
  name: string;
  description: string;
  fields: Array<RecordField>;
  createRole: boolean;
  /** Roles existentes que también reciben el privilegio (ej. Enfermeria). */
  extraRoleUuids: Array<string>;
}

export interface RecordType {
  encounterTypeUuid: string;
  name: string;
  description: string;
  privilegeName: string;
  formUuid?: string;
  roles: Array<string>;
}

// UUID estándar de OpenMRS (core) para tipos de dato y la clase "Misc".
const DATATYPE_UUIDS: Record<FieldType, string> = {
  text: '8d4a4ab4-c2cc-11de-8d13-0010c6dffd0f',
  textarea: '8d4a4ab4-c2cc-11de-8d13-0010c6dffd0f',
  number: '8d4a4488-c2cc-11de-8d13-0010c6dffd0f',
  date: '8d4a505e-c2cc-11de-8d13-0010c6dffd0f',
};
const MISC_CLASS_UUID = '8d492774-c2cc-11de-8d13-0010c6dffd0f';

const jsonHeaders = { 'Content-Type': 'application/json' };

interface EncounterTypeRest {
  uuid: string;
  name: string;
  description: string;
  editPrivilege?: { uuid: string; display: string };
}
interface FormRest {
  uuid: string;
  encounterType?: { uuid: string };
}
interface RoleRest {
  uuid: string;
  display: string;
  privileges: Array<{ display: string }>;
}

const recordTypesKey = 'residencia/record-types';

async function fetchRecordTypes(prefix: string): Promise<Array<RecordType>> {
  const [encounterTypes, forms, roles] = await Promise.all([
    openmrsFetch<{ results: Array<EncounterTypeRest> }>(
      `${restBaseUrl}/encountertype?v=custom:(uuid,name,description,editPrivilege:(uuid,display))&limit=100`,
    ),
    openmrsFetch<{ results: Array<FormRest> }>(`${restBaseUrl}/form?v=custom:(uuid,encounterType:(uuid))&limit=100`),
    openmrsFetch<{ results: Array<RoleRest> }>(
      `${restBaseUrl}/role?v=custom:(uuid,display,privileges:(display))&limit=100`,
    ),
  ]);

  return encounterTypes.data.results
    .filter((encounterType) => encounterType.editPrivilege?.display?.startsWith(prefix))
    .map((encounterType) => ({
      encounterTypeUuid: encounterType.uuid,
      name: encounterType.name,
      description: encounterType.description,
      privilegeName: encounterType.editPrivilege.display,
      formUuid: forms.data.results.find((form) => form.encounterType?.uuid === encounterType.uuid)?.uuid,
      roles: roles.data.results
        .filter((role) => role.privileges?.some((privilege) => privilege.display === encounterType.editPrivilege.display))
        .map((role) => role.display),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function useRecordTypes() {
  const { recordPrivilegePrefix } = useConfig<Config>();
  const { data, error, isLoading, mutate } = useSWR<Array<RecordType>, Error>(
    [recordTypesKey, recordPrivilegePrefix],
    () => fetchRecordTypes(recordPrivilegePrefix),
  );
  return { recordTypes: data ?? [], error, isLoading, mutate };
}

/** Reutiliza un concepto con el mismo nombre y tipo de dato si ya existe (por ejemplo, al recrear un tipo). */
async function findOrCreateConcept(name: string, shortName: string, field: RecordField, signal: AbortSignal) {
  const datatypeUuid = DATATYPE_UUIDS[field.type];
  const existing = await openmrsFetch<{
    results: Array<{ uuid: string; display: string; datatype: { uuid: string } }>;
  }>(`${restBaseUrl}/concept?q=${encodeURIComponent(name)}&v=custom:(uuid,display,datatype:(uuid))&limit=50`, {
    signal,
  });
  const match = existing.data.results.find(
    (concept) => concept.display.toLowerCase() === name.toLowerCase() && concept.datatype?.uuid === datatypeUuid,
  );
  if (match) {
    return match.uuid;
  }

  const created = await openmrsFetch<{ uuid: string }>(`${restBaseUrl}/concept`, {
    method: 'POST',
    headers: jsonHeaders,
    signal,
    body: {
      names: [
        { name, locale: 'es', conceptNameType: 'FULLY_SPECIFIED', localePreferred: true },
        { name, locale: 'en', conceptNameType: 'FULLY_SPECIFIED', localePreferred: true },
        { name: shortName, locale: 'es', conceptNameType: 'SHORT' },
      ],
      datatype: datatypeUuid,
      conceptClass: MISC_CLASS_UUID,
      ...(field.type === 'number' ? { allowDecimal: true } : {}),
    },
  });
  return created.data.uuid;
}

function buildFormSchema(
  recordType: NewRecordType,
  formUuid: string,
  encounterTypeUuid: string,
  conceptUuids: Array<string>,
) {
  return {
    name: recordType.name,
    uuid: formUuid,
    encounterType: encounterTypeUuid,
    encounter: recordType.name,
    processor: 'EncounterFormProcessor',
    version: '1.0',
    published: true,
    retired: false,
    description: recordType.description,
    referencedForms: [],
    pages: [
      {
        label: recordType.name,
        sections: [
          {
            label: recordType.name,
            isExpanded: 'true',
            questions: recordType.fields.map((field, index) => ({
              label: field.label,
              type: 'obs',
              id: `campo${index + 1}`,
              required: field.required,
              questionOptions: {
                rendering: field.type,
                concept: conceptUuids[index],
                ...(field.type === 'textarea' ? { rows: 4 } : {}),
              },
            })),
          },
        ],
      },
    ],
  };
}

async function uploadSchema(schema: object, signal: AbortSignal): Promise<string> {
  const body = new FormData();
  body.append('file', new Blob([JSON.stringify(schema)], { type: 'application/json' }), 'schema.json');
  const response = await openmrsFetch(`${restBaseUrl}/clobdata`, {
    method: 'POST',
    body,
    signal,
    headers: { Accept: null },
  });
  // El endpoint devuelve el uuid como texto plano; openmrsFetch deja el cuerpo sin leer.
  return (await response.text()).trim();
}

async function grantPrivilegeToRole(roleUuid: string, privilegeName: string, signal: AbortSignal) {
  const role = await openmrsFetch<RoleRest>(`${restBaseUrl}/role/${roleUuid}?v=custom:(uuid,display,privileges:(display))`, {
    signal,
  });
  const privileges = new Set(role.data.privileges.map((privilege) => privilege.display));
  privileges.add(privilegeName);
  await openmrsFetch(`${restBaseUrl}/role/${roleUuid}`, {
    method: 'POST',
    headers: jsonHeaders,
    signal,
    body: { privileges: [...privileges].map((name) => ({ name })) },
  });
}

/**
 * El REST de OpenMRS no deja asignar el privilegio de edición de un tipo de encuentro
 * (EncounterTypeResource solo acepta nombre y descripción), así que el tipo de encuentro se crea
 * con el formulario de la UI legacy (/admin/encounters/encounterType.form), que sí lo acepta.
 * Las páginas legacy están protegidas con CSRFGuard: el token sale de /openmrs/csrfguard.
 */
async function getCsrfToken(signal: AbortSignal): Promise<string> {
  const response = await fetch(`${window.openmrsBase}/csrfguard`, { credentials: 'same-origin', signal });
  const script = await response.text();
  const token = script.match(/masterTokenValue\s*=\s*'([^']+)'/)?.[1];
  if (!token || token.startsWith('%')) {
    throw new Error('No se pudo obtener el token CSRF de OpenMRS');
  }
  return token;
}

async function findEncounterTypeByName(name: string, signal: AbortSignal) {
  const response = await openmrsFetch<{ results: Array<EncounterTypeRest> }>(
    `${restBaseUrl}/encountertype?q=${encodeURIComponent(name)}&v=custom:(uuid,name,description,editPrivilege:(uuid,display))`,
    { signal },
  );
  return response.data.results.find((encounterType) => encounterType.name.toLowerCase() === name.toLowerCase());
}

async function createEncounterTypeWithPrivilege(
  name: string,
  description: string,
  privilegeName: string,
  signal: AbortSignal,
): Promise<string> {
  const existing = await findEncounterTypeByName(name, signal);
  if (existing?.editPrivilege?.display === privilegeName) {
    return existing.uuid;
  }
  if (existing) {
    throw new Error(`Ya existe un tipo de encuentro llamado "${name}" que no corresponde a este registro`);
  }

  const token = await getCsrfToken(signal);
  await fetch(`${window.openmrsBase}/admin/encounters/encounterType.form`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Requested-With': 'XMLHttpRequest',
      'OWASP-CSRFTOKEN': token,
    },
    body: new URLSearchParams({
      name,
      description,
      editPrivilege: privilegeName,
      viewPrivilege: '',
      save: 'Guardar',
      'OWASP-CSRFTOKEN': token,
    }),
    signal,
  });

  const created = await findEncounterTypeByName(name, signal);
  if (!created) {
    throw new Error('OpenMRS no creó el tipo de encuentro (el formulario legacy rechazó los datos)');
  }
  if (created.editPrivilege?.display !== privilegeName) {
    throw new Error('El tipo de encuentro se creó sin el privilegio de edición');
  }
  return created.uuid;
}

async function privilegeExists(name: string, signal: AbortSignal) {
  try {
    await openmrsFetch(`${restBaseUrl}/privilege/${encodeURIComponent(name)}`, { signal });
    return true;
  } catch {
    return false;
  }
}

async function findOrCreateForm(name: string, description: string, encounterTypeUuid: string, signal: AbortSignal) {
  const existing = await openmrsFetch<{
    results: Array<{ uuid: string; name: string; resources: Array<{ name: string }> }>;
  }>(`${restBaseUrl}/form?q=${encodeURIComponent(name)}&v=custom:(uuid,name,resources:(name))`, { signal });
  const match = existing.data.results.find((form) => form.name.toLowerCase() === name.toLowerCase());
  if (match) {
    return { uuid: match.uuid, hasSchema: match.resources?.some((resource) => resource.name === 'JSON schema') };
  }
  const form = await openmrsFetch<{ uuid: string }>(`${restBaseUrl}/form`, {
    method: 'POST',
    headers: jsonHeaders,
    signal,
    body: { name, description, version: '1.0', published: true, encounterType: encounterTypeUuid },
  });
  return { uuid: form.data.uuid, hasSchema: false };
}

/**
 * Crea (o completa, si quedó a medias en un intento anterior) un tipo de registro.
 * Cada paso reutiliza lo que ya exista, así que se puede reintentar sin duplicar nada.
 */
export async function createRecordType(
  recordType: NewRecordType,
  config: Pick<Config, 'recordPrivilegePrefix' | 'baseRoleUuid'>,
  abortController: AbortController,
) {
  const { signal } = abortController;
  const name = recordType.name.trim();
  const description = recordType.description.trim() || name;
  const privilegeName = `${config.recordPrivilegePrefix}${name}`;

  const conceptUuids: Array<string> = [];
  for (const field of recordType.fields) {
    conceptUuids.push(await findOrCreateConcept(`${name} - ${field.label.trim()}`, field.label.trim(), field, signal));
  }

  if (!(await privilegeExists(privilegeName, signal))) {
    await openmrsFetch(`${restBaseUrl}/privilege`, {
      method: 'POST',
      headers: jsonHeaders,
      signal,
      body: { name: privilegeName, description: `Habilita el registro "${name}"` },
    });
  }

  const encounterTypeUuid = await createEncounterTypeWithPrivilege(name, description, privilegeName, signal);

  const form = await findOrCreateForm(name, description, encounterTypeUuid, signal);
  if (!form.hasSchema) {
    const schema = buildFormSchema({ ...recordType, name }, form.uuid, encounterTypeUuid, conceptUuids);
    const clobUuid = await uploadSchema(schema, signal);
    await openmrsFetch(`${restBaseUrl}/form/${form.uuid}/resource`, {
      method: 'POST',
      headers: jsonHeaders,
      signal,
      body: { name: 'JSON schema', dataType: 'AmpathJsonSchema', valueReference: clobUuid },
    });
  }

  if (recordType.createRole) {
    const roles = await openmrsFetch<{ results: Array<RoleRest> }>(
      `${restBaseUrl}/role?v=custom:(uuid,display,privileges:(display))&limit=100`,
      { signal },
    );
    const existingRole = roles.data.results.find((role) => role.display.toLowerCase() === name.toLowerCase());
    if (existingRole) {
      await grantPrivilegeToRole(existingRole.uuid, privilegeName, signal);
    } else {
      await openmrsFetch(`${restBaseUrl}/role`, {
        method: 'POST',
        headers: jsonHeaders,
        signal,
        body: {
          name,
          description: `Registra "${name}" en la historia clínica`,
          inheritedRoles: config.baseRoleUuid ? [config.baseRoleUuid] : [],
          privileges: [{ name: privilegeName }],
        },
      });
    }
  }

  for (const roleUuid of recordType.extraRoleUuids) {
    await grantPrivilegeToRole(roleUuid, privilegeName, signal);
  }
}

/** Retira el formulario y el tipo de encuentro: deja de ofrecerse, pero lo ya registrado se conserva. */
export async function retireRecordType(recordType: RecordType, abortController: AbortController) {
  const reason = encodeURIComponent('Desactivado desde Tipos de registro');
  if (recordType.formUuid) {
    await openmrsFetch(`${restBaseUrl}/form/${recordType.formUuid}?reason=${reason}`, {
      method: 'DELETE',
      signal: abortController.signal,
    });
  }
  await openmrsFetch(`${restBaseUrl}/encountertype/${recordType.encounterTypeUuid}?reason=${reason}`, {
    method: 'DELETE',
    signal: abortController.signal,
  });
}
