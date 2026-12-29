import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import DialogoHost from './components/DialogoHost.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* Avisos e confirmações da plataforma (no lugar de alert/confirm do navegador) */}
    <DialogoHost />
  </StrictMode>,
);
