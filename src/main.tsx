import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import App from './App.tsx';
import { ClerkAuthProvider } from './services/clerkAuth';
import './index.css';

if (Capacitor.isNativePlatform()) {
  import('@capacitor/status-bar')
    .then(({ StatusBar, Style }) => {
      StatusBar.setBackgroundColor({ color: '#E4FCD6' }).catch(() => {});
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    })
    .catch(() => {});
  import('@capacitor/splash-screen')
    .then(({ SplashScreen }) => {
      setTimeout(() => {
        SplashScreen.hide().catch(() => {});
      }, 300);
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <ClerkAuthProvider>
    <App />
  </ClerkAuthProvider>
);
