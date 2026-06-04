import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <App />
          <Toaster
            position="top-right"
            containerStyle={{ zIndex: 10050 }}
            toastOptions={{
              duration: 4000,
              className: 'text-sm font-medium !shadow-lg',
              style: {
                borderRadius: '12px',
                padding: '12px 16px',
                maxWidth: '420px',
              },
              success: {
                duration: 4500,
                style: {
                  background: 'rgb(236 253 245)',
                  color: 'rgb(6 78 59)',
                  border: '1px solid rgb(167 243 208)',
                },
                iconTheme: { primary: '#059669', secondary: '#ecfdf5' },
              },
              error: {
                duration: 6000,
                style: {
                  background: 'rgb(254 242 242)',
                  color: 'rgb(127 29 29)',
                  border: '1px solid rgb(254 202 202)',
                },
                iconTheme: { primary: '#dc2626', secondary: '#fef2f2' },
              },
            }}
          />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
