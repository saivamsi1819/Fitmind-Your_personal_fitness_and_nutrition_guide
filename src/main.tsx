/**
 * main.tsx
 * --------
 * React bootstrap entry point. Mounts the root <App /> component into the DOM #root container.
 */
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
