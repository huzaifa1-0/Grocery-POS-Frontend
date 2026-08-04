import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useSessionStore } from './store/useSessionStore';
import { LoginLayout } from './layouts/LoginLayout';
import { AppRoutes } from './routes/index';
import './styles/index.css';

export function App() {
  const { loginStep } = useSessionStore();

  return (
    <BrowserRouter>
      {loginStep !== 'loggedIn' ? <LoginLayout /> : <AppRoutes />}
    </BrowserRouter>
  );
}

export default App;
