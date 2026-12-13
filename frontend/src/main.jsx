import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import '@fontsource-variable/inter';
import '@fontsource/anton/latin-400.css';
import '@fontsource-variable/manrope';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import App from './App.jsx';
import { store } from './store/index.js';
import './index.css';
import './studio.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <Toaster
          position="top-center"
          gutter={10}
          containerStyle={{ top: 84 }}
          toastOptions={{
            duration: 3200,
            style: {
              background: 'rgba(15,21,37,0.95)',
              backdropFilter: 'blur(16px)',
              color: '#f4f1ea',
              border: '1px solid rgba(255,255,255,0.09)',
              borderRadius: '16px',
              maxWidth: 'min(92vw, 400px)',
              padding: '10px 18px',
              fontFamily: '"Inter Variable", Inter, system-ui, sans-serif',
              fontSize: '13.5px',
              boxShadow: '0 12px 40px rgba(0,0,0,0.55)',
            },
            success: { iconTheme: { primary: '#86adff', secondary: '#0b0b0a' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#0b0b0a' } },
          }}
        />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
