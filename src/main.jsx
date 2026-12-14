import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Unregister any legacy broken service workers safely without triggering reload loops
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const reg of registrations) {
      reg.unregister().catch(() => {});
    }
  }).catch(() => {});
}

// Throttle unexpected chunk reload loops
window.addEventListener('error', (event) => {
  const msg = event?.message || '';
  if (msg.includes('Failed to fetch dynamically imported module') || msg.includes('Importing a module script failed')) {
    const lastReload = Number(sessionStorage.getItem('hb_last_reload') || 0);
    if (Date.now() - lastReload > 15000) {
      sessionStorage.setItem('hb_last_reload', String(Date.now()));
      window.location.reload();
    }
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
