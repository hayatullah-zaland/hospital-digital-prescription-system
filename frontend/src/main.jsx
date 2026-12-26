import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { PreferencesProvider } from './contexts/PreferencesContext.jsx';
import { HospitalBrandProvider } from './contexts/HospitalBrandContext.jsx';
import App from './App.jsx';
import './styles/index.css';

// React د HTML په root برخه کې چلوو.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <PreferencesProvider>
        <HospitalBrandProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </HospitalBrandProvider>
      </PreferencesProvider>
    </BrowserRouter>
  </StrictMode>,
);
