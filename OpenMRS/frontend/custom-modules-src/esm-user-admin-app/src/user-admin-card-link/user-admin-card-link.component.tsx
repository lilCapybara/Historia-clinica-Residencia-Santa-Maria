import React from 'react';
import { useTranslation } from 'react-i18next';
import { ClickableTile, Layer } from '@carbon/react';
import { ArrowRight } from '@carbon/react/icons';

// Las clases heading/content/iconWrapper las estiliza la página de System Administration,
// igual que en los cards de los demás módulos.
const UserAdminCardLink: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Layer>
      <ClickableTile href={`${window.getOpenmrsSpaBase()}user-administration`}>
        <div>
          <div className="heading">{t('manageUsers', 'Manage users')}</div>
          <div className="content">{t('userAdministration', 'User administration')}</div>
        </div>
        <div className="iconWrapper">
          <ArrowRight size={16} />
        </div>
      </ClickableTile>
    </Layer>
  );
};

export default UserAdminCardLink;
