import React from 'react';
import { createRoot } from 'react-dom/client';
import { GameUI } from './ui/GameUI';
import './style.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><GameUI /></React.StrictMode>);
