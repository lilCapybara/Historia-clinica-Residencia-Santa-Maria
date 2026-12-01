import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  DataTableSkeleton,
  Search,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react';
import { Add, Catalog } from '@carbon/react/icons';
import { ErrorState } from '@openmrs/esm-framework';
import { useUsers } from '../users.resource';
import styles from './users-list.scss';

const UsersList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { users, error, isLoading } = useUsers();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return users;
    }
    return users.filter(
      (user) =>
        user.person?.display?.toLowerCase().includes(term) ||
        user.username?.toLowerCase().includes(term) ||
        user.roles?.some((role) => role.display.toLowerCase().includes(term)),
    );
  }, [users, searchTerm]);

  if (error) {
    return <ErrorState error={error} headerTitle={t('users', 'Users')} />;
  }

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>{t('userAdministration', 'User administration')}</h3>
          <p className={styles.subtitle}>
            {t('userAdministrationDescription', 'Create accounts for professionals and assign their roles')}
          </p>
        </div>
        <div className={styles.actions}>
          <Button kind="tertiary" renderIcon={Catalog} onClick={() => navigate('/record-types')}>
            {t('recordTypes', 'Record types')}
          </Button>
          <Button kind="primary" renderIcon={Add} onClick={() => navigate('/new')}>
            {t('newUser', 'New user')}
          </Button>
        </div>
      </div>

      <Search
        size="lg"
        labelText={t('searchUsers', 'Search users')}
        placeholder={t('searchUsersPlaceholder', 'Search by name, username or role')}
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
      />

      {isLoading ? (
        <DataTableSkeleton role="progressbar" columnCount={4} showHeader={false} showToolbar={false} />
      ) : (
        <TableContainer>
          <Table size="md" useZebraStyles>
            <TableHead>
              <TableRow>
                <TableHeader>{t('name', 'Name')}</TableHeader>
                <TableHeader>{t('username', 'Username')}</TableHeader>
                <TableHeader>{t('roles', 'Roles')}</TableHeader>
                <TableHeader>{t('status', 'Status')}</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.uuid} className={styles.clickableRow} onClick={() => navigate(`/${user.uuid}`)}>
                  <TableCell>{user.person?.display}</TableCell>
                  <TableCell>{user.username || user.systemId}</TableCell>
                  <TableCell>
                    {user.roles?.map((role) => (
                      <Tag key={role.uuid} type="blue" size="sm">
                        {role.display}
                      </Tag>
                    ))}
                  </TableCell>
                  <TableCell>
                    {user.retired ? (
                      <Tag type="gray" size="sm">
                        {t('disabled', 'Disabled')}
                      </Tag>
                    ) : (
                      <Tag type="green" size="sm">
                        {t('active', 'Active')}
                      </Tag>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filteredUsers.length === 0 && <p className={styles.empty}>{t('noUsersFound', 'No users found')}</p>}
        </TableContainer>
      )}
    </div>
  );
};

export default UsersList;
