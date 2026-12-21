import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { I18nProvider } from './i18n/I18nContext';
import './styles.css';

const isAdminRoute =
  typeof window !== 'undefined' &&
  (window.location.pathname.toLowerCase() === '/admin' ||
    window.location.pathname.toLowerCase().startsWith('/admin/'));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <I18nProvider>
        {isAdminRoute ? <AdminDashboard /> : <App />}
      </I18nProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
