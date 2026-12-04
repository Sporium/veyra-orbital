import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

// Diagnostics: ?diag=<name> sets html[data-diag], and journey.css switches one suspect off per name.
const diag = new URLSearchParams(location.search).get('diag');
if (diag) document.documentElement.dataset.diag = diag;

const root = document.getElementById('root');
if (!root) throw new Error('#root missing from index.html');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
