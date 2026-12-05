import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Purge legacy demo data only once if present
try {
  const localMem = localStorage.getItem('olw_local_memories');
  if (localMem && localMem.includes('demo-memory-1')) {
    localStorage.removeItem('olw_local_memories');
  }
  const localStrips = localStorage.getItem('olw_local_photostrips');
  if (localStrips && localStrips.includes('demo-strip-1')) {
    localStorage.removeItem('olw_local_photostrips');
  }
  localStorage.removeItem('olw_demo_user');
} catch {
  // Ignore
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
