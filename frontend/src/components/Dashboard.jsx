import React, { useEffect, useState } from 'react';

const Dashboard = () => {
  const [data, setData] = useState({ total_records: 0, history: [] });
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('http://localhost:8000/attendance/analytics/');
      const result = await res.json();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 10000); // refresh every 10s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="animate-fade-in">
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <h3 style={{ color: 'var(--text-secondary)' }}>Total Attendance Records</h3>
          <div className="stat-value">{data.total_records}</div>
          <p style={{ fontSize: '0.875rem', color: 'var(--success-color)' }}>↑ System Active</p>
        </div>
        <div className="glass-panel stat-card">
          <h3 style={{ color: 'var(--text-secondary)' }}>Today's Check-ins</h3>
          <div className="stat-value">
            {data.history.filter(h => new Date(h.timestamp).toDateString() === new Date().toDateString()).length}
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Active users today</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>Recent Activity</h2>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>Loading data...</div>
        ) : data.history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>No attendance records found.</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>ID</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.history.slice().reverse().map(record => (
                  <tr key={record.id}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{record.user}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{record.employee_id}</td>
                    <td>{new Date(record.timestamp).toLocaleString()}</td>
                    <td>
                      <span style={{ 
                        background: 'rgba(16, 185, 129, 0.2)', 
                        color: 'var(--success-color)',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '999px',
                        fontSize: '0.875rem',
                        fontWeight: 500
                      }}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
