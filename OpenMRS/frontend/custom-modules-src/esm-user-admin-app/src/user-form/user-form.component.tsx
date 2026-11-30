import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useSWRConfig } from 'swr';
import {
  Button,
  ButtonSet,
  Checkbox,
  Form,
  FormGroup,
  InlineLoading,
  InlineNotification,
  PasswordInput,
  RadioButton,
  RadioButtonGroup,
  Stack,
  TextInput,
} from '@carbon/react';
import { ArrowLeft } from '@carbon/react/icons';
import { ErrorState, showSnackbar, useConfig } from '@openmrs/esm-framework';
import type { Config } from '../config-schema';
import type { Gender } from '../types';
import { validatePassword } from '../password-policy';
import {
  changeUserPassword,
  createUser,
  extractErrorMessage,
  updateUserRoles,
  useAssignableRoles,
  useUser,
  usersUrl,
} from '../users.resource';
import styles from './user-form.scss';

const UserForm: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const { userUuid } = useParams();
  const isEditing = Boolean(userUuid);
  const { createProviderByDefault } = useConfig<Config>();
  const { user, error: userError, isLoading: isLoadingUser } = useUser(userUuid);
  const { roles, error: rolesError, isLoading: isLoadingRoles } = useAssignableRoles();

  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [gender, setGender] = useState<Gender>('F');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<Array<string>>([]);
  const [createProvider, setCreateProvider] = useState(createProviderByDefault);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setUsername(user.username || user.systemId);
      setSelectedRoles(user.roles.map((role) => role.uuid));
    }
  }, [user]);

  const toggleRole = (roleUuid: string, checked: boolean) =>
    setSelectedRoles((current) => (checked ? [...current, roleUuid] : current.filter((uuid) => uuid !== roleUuid)));

  // Al editar, la contraseña es opcional: solo se cambia si se escribe una nueva.
  const passwordRequired = !isEditing || password.length > 0;
  const passwordErrorKey = passwordRequired ? validatePassword(password, username) : null;
  const passwordErrors: Record<string, string> = {
    passwordTooShort: t('passwordTooShort', 'Must be at least 8 characters long'),
    passwordNeedsUpperAndLower: t('passwordNeedsUpperAndLower', 'Must contain uppercase and lowercase letters'),
    passwordNeedsDigit: t('passwordNeedsDigit', 'Must contain at least one digit'),
    passwordMatchesUsername: t('passwordMatchesUsername', 'Must be different from the username'),
  };
  const errors = {
    givenName: !isEditing && !givenName.trim() ? t('required', 'Required') : null,
    familyName: !isEditing && !familyName.trim() ? t('required', 'Required') : null,
    username: !isEditing && !username.trim() ? t('required', 'Required') : null,
    password: passwordErrorKey ? passwordErrors[passwordErrorKey] : null,
    confirmPassword:
      passwordRequired && password !== confirmPassword ? t('passwordsDoNotMatch', 'Passwords do not match') : null,
    roles: selectedRoles.length === 0 ? t('selectAtLeastOneRole', 'Select at least one role') : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setSubmitError(null);
    if (hasErrors) {
      return;
    }

    setIsSubmitting(true);
    const abortController = new AbortController();
    try {
      if (isEditing) {
        await updateUserRoles(userUuid, selectedRoles, abortController);
        if (password) {
          await changeUserPassword(userUuid, password, abortController);
        }
      } else {
        await createUser(
          {
            givenName: givenName.trim(),
            familyName: familyName.trim(),
            gender,
            username: username.trim(),
            password,
            roleUuids: selectedRoles,
            createProvider,
          },
          abortController,
        );
      }
      // Sin await: el listado se recarga en segundo plano mientras ya se muestra.
      mutate((key) => typeof key === 'string' && key.includes('/user'));
      showSnackbar({
        kind: 'success',
        title: isEditing ? t('userUpdated', 'User updated') : t('userCreated', 'User created'),
        subtitle: username,
      });
      navigate('/');
    } catch (error) {
      setSubmitError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (userError || rolesError) {
    return <ErrorState error={userError ?? rolesError} headerTitle={t('userAdministration', 'User administration')} />;
  }

  if ((isEditing && isLoadingUser) || isLoadingRoles) {
    return <InlineLoading description={t('loading', 'Loading') + '...'} />;
  }

  const showError = (field: keyof typeof errors) => (submitted ? errors[field] : null);

  return (
    <Form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Button kind="ghost" size="sm" renderIcon={ArrowLeft} onClick={() => navigate('/')}>
        {t('backToUsers', 'Back to users')}
      </Button>
      <h3 className={styles.title}>
        {isEditing ? t('editUser', 'Edit user: {{name}}', { name: user?.person?.display }) : t('newUser', 'New user')}
      </h3>

      <Stack gap={6}>
        {!isEditing && (
          <FormGroup legendText={t('personalData', 'Personal data')}>
            <Stack gap={5}>
              <TextInput
                id="givenName"
                labelText={t('givenName', 'Given name')}
                value={givenName}
                onChange={(event) => setGivenName(event.target.value)}
                invalid={Boolean(showError('givenName'))}
                invalidText={showError('givenName')}
              />
              <TextInput
                id="familyName"
                labelText={t('familyName', 'Family name')}
                value={familyName}
                onChange={(event) => setFamilyName(event.target.value)}
                invalid={Boolean(showError('familyName'))}
                invalidText={showError('familyName')}
              />
              <RadioButtonGroup
                legendText={t('gender', 'Gender')}
                name="gender"
                valueSelected={gender}
                onChange={(value) => setGender(value as Gender)}>
                <RadioButton id="gender-f" labelText={t('female', 'Female')} value="F" />
                <RadioButton id="gender-m" labelText={t('male', 'Male')} value="M" />
                <RadioButton id="gender-o" labelText={t('other', 'Other')} value="O" />
              </RadioButtonGroup>
            </Stack>
          </FormGroup>
        )}

        <FormGroup legendText={t('account', 'Account')}>
          <Stack gap={5}>
            <TextInput
              id="username"
              labelText={t('username', 'Username')}
              value={username}
              readOnly={isEditing}
              onChange={(event) => setUsername(event.target.value)}
              invalid={Boolean(showError('username'))}
              invalidText={showError('username')}
            />
            <PasswordInput
              id="password"
              autoComplete="new-password"
              labelText={isEditing ? t('newPasswordOptional', 'New password (optional)') : t('password', 'Password')}
              helperText={t(
                'passwordHelper',
                'At least 8 characters, with uppercase, lowercase and a digit',
              )}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              invalid={Boolean(showError('password'))}
              invalidText={showError('password')}
            />
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              labelText={t('confirmPassword', 'Confirm password')}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              invalid={Boolean(showError('confirmPassword'))}
              invalidText={showError('confirmPassword')}
            />
            {!isEditing && (
              <Checkbox
                id="createProvider"
                labelText={t('createProvider', 'Create provider account (needed to record encounters)')}
                checked={createProvider}
                onChange={(_, { checked }) => setCreateProvider(checked)}
              />
            )}
          </Stack>
        </FormGroup>

        <FormGroup
          legendText={t('roles', 'Roles')}
          invalid={Boolean(showError('roles'))}
          message={Boolean(showError('roles'))}
          messageText={showError('roles')}>
          <div className={styles.roles}>
            {roles.map((role) => (
              <Checkbox
                key={role.uuid}
                id={`role-${role.uuid}`}
                labelText={role.display}
                helperText={role.description}
                checked={selectedRoles.includes(role.uuid)}
                onChange={(_, { checked }) => toggleRole(role.uuid, checked)}
              />
            ))}
          </div>
        </FormGroup>

        {submitError && (
          <InlineNotification
            kind="error"
            lowContrast
            hideCloseButton
            title={t('errorSaving', 'Could not save the user')}
            subtitle={submitError}
          />
        )}

        <ButtonSet className={styles.buttons}>
          <Button kind="secondary" onClick={() => navigate('/')}>
            {t('cancel', 'Cancel')}
          </Button>
          <Button kind="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <InlineLoading description={t('saving', 'Saving') + '...'} />
            ) : isEditing ? (
              t('saveChanges', 'Save changes')
            ) : (
              t('createUser', 'Create user')
            )}
          </Button>
        </ButtonSet>
      </Stack>
    </Form>
  );
};

export default UserForm;
