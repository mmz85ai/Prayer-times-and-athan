
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

const container = document.getElementById('root');

if (container) {
  try {
    const root = createRoot(container);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  } catch (e) {
    console.error("Root Mount Error:", e);
    container.innerHTML = `
      <div style="display: flex; height: 100vh; justify-content: center; align-items: center; text-align: center; font-family: sans-serif; color: #ef4444;">
        <div>
          <h1>Startup Error</h1>
          <p>Failed to initialize application.</p>
        </div>
      </div>
    `;
  }
} else {
  console.error("Root element not found");
}
