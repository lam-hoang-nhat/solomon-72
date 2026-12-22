import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/sakuga.css';
import './styles/layout.css';
import './styles/arena25d.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
