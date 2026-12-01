import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  ButtonSet,
  Checkbox,
  Form,
  FormGroup,
  InlineLoading,
  InlineNotification,
  Select,
  SelectItem,
  Stack,
  TextArea,
  TextInput,
} from '@carbon/react';
import { Add, ArrowLeft, TrashCan } from '@carbon/react/icons';
import { showSnackbar, useConfig } from '@openmrs/esm-framework';
import type { Config } from '../config-schema';
import { extractErrorMessage, useAssignableRoles } from '../users.resource';
import { createRecordType, useRecordTypes, type FieldType, type RecordField } from './record-types.resource';
import styles from '../user-form/user-form.scss';
import ownStyles from './record-types.scss';

// Los nombres de rol y de tipo de encuentro admiten hasta 50 caracteres en OpenMRS.
const MAX_NAME_LENGTH = 50;

const emptyField = (): RecordField => ({ label: '', type: 'textarea', required: false });

const RecordTypeForm: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const config = useConfig<Config>();
  const { recordTypes, mutate } = useRecordTypes();
  const { roles } = useAssignableRoles();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<Array<RecordField>>([
    { label: t('defaultFieldTitle', 'Title'), type: 'text', required: true },
    { label: t('defaultFieldNote', 'Note'), type: 'textarea', required: false },
  ]);
  const [createRole, setCreateRole] = useState(true);
  const [extraRoleUuids, setExtraRoleUuids] = useState<Array<string>>([]);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fieldTypes: Array<{ value: FieldType; label: string }> = [
    { value: 'text', label: t('fieldTypeText', 'Short text') },
    { value: 'textarea', label: t('fieldTypeTextarea', 'Long text') },
    { value: 'number', label: t('fieldTypeNumber', 'Number') },
    { value: 'date', label: t('fieldTypeDate', 'Date') },
  ];

  const updateField = (index: number, change: Partial<RecordField>) =>
    setFields((current) => current.map((field, i) => (i === index ? { ...field, ...change } : field)));

  const trimmedName = name.trim();
  const labels = fields.map((field) => field.label.trim().toLowerCase());
  const errors = {
    name: !trimmedName
      ? t('required', 'Required')
      : trimmedName.length > MAX_NAME_LENGTH
        ? t('nameTooLong', 'Maximum {{max}} characters', { max: MAX_NAME_LENGTH })
        : recordTypes.some(
              (recordType) => recordType.formUuid && recordType.name.toLowerCase() === trimmedName.toLowerCase(),
            )
          ? t('nameAlreadyExists', 'A record type with this name already exists')
          : null,
    fields: fields.length === 0 ? t('atLeastOneField', 'Add at least one field') : null,
    fieldLabels: fields.map((field, index) =>
      !field.label.trim()
        ? t('required', 'Required')
        : labels.indexOf(labels[index]) !== index
          ? t('duplicateField', 'Repeated field')
          : null,
    ),
  };
  const hasErrors = Boolean(errors.name || errors.fields || errors.fieldLabels.some(Boolean));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setSubmitError(null);
    if (hasErrors) {
      return;
    }
    setIsSubmitting(true);
    try {
      await createRecordType(
        {
          name: trimmedName,
          description: description.trim(),
          fields: fields.map((field) => ({ ...field, label: field.label.trim() })),
          createRole,
          extraRoleUuids,
        },
        config,
        new AbortController(),
      );
      mutate();
      showSnackbar({ kind: 'success', title: t('recordTypeCreated', 'Record type created'), subtitle: trimmedName });
      navigate('/record-types');
    } catch (error) {
      setSubmitError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Button kind="ghost" size="sm" renderIcon={ArrowLeft} onClick={() => navigate('/record-types')}>
        {t('backToRecordTypes', 'Back to record types')}
      </Button>
      <h3 className={styles.title}>{t('newRecordType', 'New record type')}</h3>

      <Stack gap={6}>
        <TextInput
          id="recordTypeName"
          labelText={t('recordTypeName', 'Name (e.g. Music workshop)')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          invalid={submitted && Boolean(errors.name)}
          invalidText={errors.name}
        />
        <TextArea
          id="recordTypeDescription"
          labelText={t('descriptionOptional', 'Description (optional)')}
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <FormGroup
          legendText={t('fields', 'Fields the professional fills in')}
          invalid={submitted && Boolean(errors.fields)}
          message={submitted && Boolean(errors.fields)}
          messageText={errors.fields}>
          <Stack gap={4}>
            {fields.map((field, index) => (
              <div key={index} className={ownStyles.fieldRow}>
                <TextInput
                  id={`field-label-${index}`}
                  labelText={t('fieldLabel', 'Field name')}
                  value={field.label}
                  onChange={(event) => updateField(index, { label: event.target.value })}
                  invalid={submitted && Boolean(errors.fieldLabels[index])}
                  invalidText={errors.fieldLabels[index]}
                />
                <Select
                  id={`field-type-${index}`}
                  labelText={t('fieldType', 'Type')}
                  value={field.type}
                  onChange={(event) => updateField(index, { type: event.target.value as FieldType })}>
                  {fieldTypes.map((fieldType) => (
                    <SelectItem key={fieldType.value} value={fieldType.value} text={fieldType.label} />
                  ))}
                </Select>
                <Checkbox
                  id={`field-required-${index}`}
                  labelText={t('requiredField', 'Required')}
                  checked={field.required}
                  onChange={(_, { checked }) => updateField(index, { required: checked })}
                />
                <Button
                  kind="ghost"
                  size="md"
                  hasIconOnly
                  renderIcon={TrashCan}
                  iconDescription={t('removeField', 'Remove field')}
                  onClick={() => setFields((current) => current.filter((_, i) => i !== index))}
                />
              </div>
            ))}
            <div>
              <Button
                kind="tertiary"
                size="sm"
                renderIcon={Add}
                onClick={() => setFields((current) => [...current, emptyField()])}>
                {t('addField', 'Add field')}
              </Button>
            </div>
          </Stack>
        </FormGroup>

        <FormGroup legendText={t('whoCanRecord', 'Who can record it')}>
          <Stack gap={4}>
            <Checkbox
              id="createRole"
              labelText={t('createRoleWithSameName', 'Create a role with the same name (to assign it to users)')}
              checked={createRole}
              onChange={(_, { checked }) => setCreateRole(checked)}
            />
            <p className={ownStyles.helper}>{t('alsoEnableForRoles', 'Also enable it for these existing roles:')}</p>
            <div className={styles.roles}>
              {roles.map((role) => (
                <Checkbox
                  key={role.uuid}
                  id={`extra-role-${role.uuid}`}
                  labelText={role.display}
                  checked={extraRoleUuids.includes(role.uuid)}
                  onChange={(_, { checked }) =>
                    setExtraRoleUuids((current) =>
                      checked ? [...current, role.uuid] : current.filter((uuid) => uuid !== role.uuid),
                    )
                  }
                />
              ))}
            </div>
          </Stack>
        </FormGroup>

        {submitError && (
          <InlineNotification
            kind="error"
            lowContrast
            hideCloseButton
            title={t('errorSavingRecordType', 'Could not create the record type')}
            subtitle={submitError}
          />
        )}

        <ButtonSet className={styles.buttons}>
          <Button kind="secondary" onClick={() => navigate('/record-types')}>
            {t('cancel', 'Cancel')}
          </Button>
          <Button kind="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <InlineLoading description={t('saving', 'Saving') + '...'} />
            ) : (
              t('createRecordType', 'Create record type')
            )}
          </Button>
        </ButtonSet>
      </Stack>
    </Form>
  );
};

export default RecordTypeForm;
