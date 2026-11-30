import useSWR from 'swr';
import { openmrsFetch, restBaseUrl, useConfig, type FetchResponse } from '@openmrs/esm-framework';
import type { Config } from './config-schema';
import type { NewUserPayload, Role, User } from './types';

const userRepresentation =
  'custom:(uuid,username,systemId,display,retired,person:(uuid,display,gender),roles:(uuid,display,description))';

export const usersUrl = `${restBaseUrl}/user?v=${userRepresentation}&limit=100`;

export function useUsers() {
  const { data, error, isLoading, mutate } = useSWR<FetchResponse<{ results: Array<User> }>, Error>(
    usersUrl,
    openmrsFetch,
  );
  return { users: data?.data?.results ?? [], error, isLoading, mutate };
}

export function useUser(uuid: string) {
  const { data, error, isLoading, mutate } = useSWR<FetchResponse<User>, Error>(
    uuid ? `${restBaseUrl}/user/${uuid}?v=${userRepresentation}` : null,
    openmrsFetch,
  );
  return { user: data?.data, error, isLoading, mutate };
}

export function useAssignableRoles() {
  const { hiddenRoles } = useConfig<Config>();
  const { data, error, isLoading } = useSWR<FetchResponse<{ results: Array<Role> }>, Error>(
    `${restBaseUrl}/role?v=custom:(uuid,display,description)&limit=100`,
    openmrsFetch,
  );
  const roles = (data?.data?.results ?? [])
    .filter((role) => !hiddenRoles.includes(role.display))
    .sort((a, b) => a.display.localeCompare(b.display));
  return { roles, error, isLoading };
}

/**
 * Crea la persona y el usuario en una sola llamada (el REST acepta la persona anidada)
 * y, si se pide, la cuenta de proveedor asociada a esa persona.
 */
export async function createUser(payload: NewUserPayload, abortController: AbortController) {
  const response = await openmrsFetch<User>(`${restBaseUrl}/user`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: abortController.signal,
    body: {
      username: payload.username,
      password: payload.password,
      person: {
        names: [{ givenName: payload.givenName, familyName: payload.familyName, preferred: true }],
        gender: payload.gender,
      },
      roles: payload.roleUuids,
    },
  });

  if (payload.createProvider) {
    await openmrsFetch(`${restBaseUrl}/provider`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: abortController.signal,
      body: {
        person: response.data.person.uuid,
        identifier: payload.username,
      },
    });
  }

  return response.data;
}

export function updateUserRoles(userUuid: string, roleUuids: Array<string>, abortController: AbortController) {
  return openmrsFetch(`${restBaseUrl}/user/${userUuid}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: abortController.signal,
    body: { roles: roleUuids },
  });
}

export function changeUserPassword(userUuid: string, newPassword: string, abortController: AbortController) {
  return openmrsFetch(`${restBaseUrl}/password/${userUuid}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: abortController.signal,
    body: { newPassword },
  });
}

/** Mensaje legible del error que devuelve el REST de OpenMRS (validaciones, contraseña débil, etc.). */
export function extractErrorMessage(error: unknown): string {
  const body = (error as { responseBody?: { error?: { message?: string; globalErrors?: Array<{ message: string }> } } })
    ?.responseBody?.error;
  return body?.globalErrors?.[0]?.message ?? body?.message ?? (error as Error)?.message ?? String(error);
}
