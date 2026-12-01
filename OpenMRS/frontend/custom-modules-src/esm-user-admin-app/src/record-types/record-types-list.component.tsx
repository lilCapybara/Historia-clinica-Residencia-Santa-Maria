import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  DataTableSkeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react';
import { Add, ArrowLeft } from '@carbon/react/icons';
import { ErrorState, showSnackbar } from '@openmrs/esm-framework';
import { extractErrorMessage } from '../users.resource';
import { retireRecordType, useRecordTypes, type RecordType } from './record-types.resource';
import styles from '../users-list/users-list.scss';

const RecordTypesList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { recordTypes, error, isLoading, mutate } = useRecordTypes();
  const [retiring, setRetiring] = useState<string | null>(null);

  const handleRetire = async (recordType: RecordType) => {
    if (!window.confirm(t('confirmRetireRecordType', 'Disable "{{name}}"?', { name: recordType.name }))) {
      return;
    }
    setRetiring(recordType.encounterTypeUuid);
    try {
      await retireRecordType(recordType, new AbortController());
      mutate();
      showSnackbar({ kind: 'success', title: t('recordTypeRetired', 'Record type disabled'), subtitle: recordType.name });
    } catch (e) {
      showSnackbar({ kind: 'error', title: t('errorSaving', 'Could not save'), subtitle: extractErrorMessage(e) });
    } finally {
      setRetiring(null);
    }
  };

  if (error) {
    return <ErrorState error={error} headerTitle={t('recordTypes', 'Record types')} />;
  }

  return (
    <div>
      <Button kind="ghost" size="sm" renderIcon={ArrowLeft} onClick={() => navigate('/')}>
        {t('backToUsers', 'Back to users')}
      </Button>
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>{t('recordTypes', 'Record types')}</h3>
          <p className={styles.subtitle}>
            {t(
              'recordTypesDescription',
              'What each professional records in the clinical record. Assign the role with the same name to a user so they can use it.',
            )}
          </p>
        </div>
        <Button kind="primary" renderIcon={Add} onClick={() => navigate('/record-types/new')}>
          {t('newRecordType', 'New record type')}
        </Button>
      </div>

      {isLoading ? (
        <DataTableSkeleton role="progressbar" columnCount={4} showHeader={false} showToolbar={false} />
      ) : (
        <TableContainer>
          <Table size="md" useZebraStyles>
            <TableHead>
              <TableRow>
                <TableHeader>{t('name', 'Name')}</TableHeader>
                <TableHeader>{t('description', 'Description')}</TableHeader>
                <TableHeader>{t('enabledForRoles', 'Enabled for roles')}</TableHeader>
                <TableHeader />
              </TableRow>
            </TableHead>
            <TableBody>
              {recordTypes.map((recordType) => (
                <TableRow key={recordType.encounterTypeUuid}>
                  <TableCell>
                    {recordType.name}
                    {!recordType.formUuid && (
                      <Tag type="red" size="sm">
                        {t('noForm', 'No form')}
                      </Tag>
                    )}
                  </TableCell>
                  <TableCell>{recordType.description}</TableCell>
                  <TableCell>
                    {recordType.roles.map((role) => (
                      <Tag key={role} type="blue" size="sm">
                        {role}
                      </Tag>
                    ))}
                  </TableCell>
                  <TableCell>
                    <Button
                      kind="danger--ghost"
                      size="sm"
                      disabled={retiring === recordType.encounterTypeUuid}
                      onClick={() => handleRetire(recordType)}>
                      {t('disable', 'Disable')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {recordTypes.length === 0 && <p className={styles.empty}>{t('noRecordTypes', 'No record types yet')}</p>}
        </TableContainer>
      )}
    </div>
  );
};

export default RecordTypesList;
