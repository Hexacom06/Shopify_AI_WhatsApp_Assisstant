import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Import Polaris v12 CSS first
import '@shopify/polaris/build/esm/styles.css';

// Import Tailwind CSS (which contains customizations)
import './index.css';

createRoot(document.getElementById('root')).render(<App />);
