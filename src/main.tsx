import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Catch and suppress benign Vite/HMR WebSocket connection errors and unhandled rejections
if (typeof window !== 'undefined') {
  const handleViteError = (event: any) => {
    const message = event.reason 
      ? String(event.reason.message || event.reason) 
      : String(event.message || '');
    
    if (
      message && (
        message.includes('websocket') || 
        message.includes('WebSocket') || 
        message.includes('vite') || 
        message.includes('HMR')
      )
    ) {
      event.preventDefault();
      event.stopPropagation();
      return true;
    }
  };

  window.addEventListener('error', handleViteError, true);
  window.addEventListener('unhandledrejection', handleViteError, true);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
