// File: src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import SuhuDashboard from './suhudashboard.jsx'; // Import komponen Anda
import './index.css'; // 👈 INI YANG MEMUAT TAILWIND CSS

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SuhuDashboard />
  </React.StrictMode>,
);