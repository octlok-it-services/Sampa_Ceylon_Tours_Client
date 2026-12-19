import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Fade the brand loading screen away once the app is up
setTimeout(() => {
  const loader = document.getElementById('boot-loader');
  if (loader) {
    loader.classList.add('done');
    setTimeout(() => loader.remove(), 700);
  }
}, 1100);
