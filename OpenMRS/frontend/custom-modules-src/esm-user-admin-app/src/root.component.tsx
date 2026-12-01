import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import UsersList from './users-list/users-list.component';
import UserForm from './user-form/user-form.component';
import RecordTypesList from './record-types/record-types-list.component';
import RecordTypeForm from './record-types/record-type-form.component';
import styles from './root.scss';

const Root: React.FC = () => {
  return (
    <main className={`omrs-main-content ${styles.container}`}>
      <BrowserRouter basename={`${window.getOpenmrsSpaBase()}user-administration`}>
        <Routes>
          <Route path="/" element={<UsersList />} />
          <Route path="/new" element={<UserForm />} />
          <Route path="/record-types" element={<RecordTypesList />} />
          <Route path="/record-types/new" element={<RecordTypeForm />} />
          <Route path="/:userUuid" element={<UserForm />} />
        </Routes>
      </BrowserRouter>
    </main>
  );
};

export default Root;
