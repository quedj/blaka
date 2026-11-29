import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ClerkAuthProvider } from './services/clerkAuth';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ClerkAuthProvider>
    <App />
  </ClerkAuthProvider>
);
