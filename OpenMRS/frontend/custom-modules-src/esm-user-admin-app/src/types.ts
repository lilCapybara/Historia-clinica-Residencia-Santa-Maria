export interface Role {
  uuid: string;
  display: string;
  description?: string;
}

export interface User {
  uuid: string;
  username: string;
  systemId: string;
  display: string;
  retired: boolean;
  person: {
    uuid: string;
    display: string;
    gender: string;
  };
  roles: Array<Role>;
}

export type Gender = 'F' | 'M' | 'O' | 'U';

export interface NewUserPayload {
  givenName: string;
  familyName: string;
  gender: Gender;
  username: string;
  password: string;
  roleUuids: Array<string>;
  createProvider: boolean;
}
