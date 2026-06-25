import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import Registration from './components/Registration';
import LiveAttendance from './components/LiveAttendance';
import './index.css';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="container">
      <header className="header">
        <h1>Smart Face Attendance</h1>
        <p style={{ color: 'var(--text-secondary)' }}>AI-Powered Automated Attendance System</p>
      </header>

      <nav className="nav">
        <button 
          className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Analytics Dashboard
        </button>
        <button 
          className={`nav-link ${activeTab === 'registration' ? 'active' : ''}`}
          onClick={() => setActiveTab('registration')}
        >
          Register User
        </button>
        <button 
          className={`nav-link ${activeTab === 'live' ? 'active' : ''}`}
          onClick={() => setActiveTab('live')}
        >
          Live Attendance Kiosk
        </button>
      </nav>

      <main>
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'registration' && <Registration />}
        {activeTab === 'live' && <LiveAttendance />}
      </main>
    </div>
  );
}

export default App;
