"use client";

import Link from "next/link";

export default function DashboardPage() {
  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>SyncCloud</h1>
          <p>Universal AI Cloud Migration Platform</p>
        </div>

        <Link href="/login" className="logout-btn">
          Logout
        </Link>
      </header>

      <section className="welcome-section">
        <h2>Welcome to SyncCloud 👋</h2>
        <p>
          Manage your cloud accounts, migrations, resources and migration
          history from one place.
        </p>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">☁️</span>
          <h3>Cloud Accounts</h3>
          <p className="stat-number">0</p>
          <span className="stat-label">Connected Accounts</span>
        </div>

        <div className="stat-card">
          <span className="stat-icon">🔄</span>
          <h3>Active Migrations</h3>
          <p className="stat-number">0</p>
          <span className="stat-label">Currently Running</span>
        </div>

        <div className="stat-card">
          <span className="stat-icon">✅</span>
          <h3>Completed</h3>
          <p className="stat-number">0</p>
          <span className="stat-label">Successful Migrations</span>
        </div>

        <div className="stat-card">
          <span className="stat-icon">⚠️</span>
          <h3>Attention</h3>
          <p className="stat-number">0</p>
          <span className="stat-label">Requires Attention</span>
        </div>
      </section>

      <section className="quick-actions">
        <h2>Quick Actions</h2>

        <div className="action-grid">
          <Link href="/cloud-accounts" className="action-card">
            <span>☁️</span>
            <div>
              <h3>Cloud Accounts</h3>
              <p>Connect and manage your cloud accounts.</p>
            </div>
          </Link>

          <Link href="/migration" className="action-card">
            <span>🚀</span>
            <div>
              <h3>Start Migration</h3>
              <p>Move your resources between cloud platforms.</p>
            </div>
          </Link>

          <Link href="/migration-history" className="action-card">
            <span>📋</span>
            <div>
              <h3>Migration History</h3>
              <p>View your previous migration activities.</p>
            </div>
          </Link>
        </div>
      </section>

      <section className="recent-section">
        <div className="section-heading">
          <h2>Recent Activity</h2>
          <span>No recent activity</span>
        </div>

        <div className="empty-state">
          <div>📊</div>
          <h3>No migrations yet</h3>
          <p>
            Connect a cloud account and start your first migration to see
            activity here.
          </p>
        </div>
      </section>

      <style jsx>{`
        .dashboard {
          min-height: 100vh;
          background: #f5f8fc;
          color: #172033;
          padding: 0 50px 50px;
          font-family: Arial, sans-serif;
        }

        .dashboard-header {
          min-height: 80px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #e1e7ef;
          background: white;
          margin: 0 -50px;
          padding: 0 50px;
        }

        .dashboard-header h1 {
          margin: 0;
          font-size: 26px;
          color: #1769e0;
        }

        .dashboard-header p {
          margin: 4px 0 0;
          color: #687386;
          font-size: 13px;
        }

        .logout-btn {
          text-decoration: none;
          color: #1769e0;
          border: 1px solid #1769e0;
          padding: 9px 18px;
          border-radius: 7px;
          font-size: 14px;
          font-weight: 600;
        }

        .logout-btn:hover {
          background: #1769e0;
          color: white;
        }

        .welcome-section {
          padding: 42px 0 28px;
        }

        .welcome-section h2 {
          margin: 0 0 8px;
          font-size: 30px;
        }

        .welcome-section p {
          margin: 0;
          color: #687386;
          font-size: 15px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .stat-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 22px;
          box-shadow: 0 3px 12px rgba(20, 50, 90, 0.05);
        }

        .stat-icon {
          font-size: 25px;
        }

        .stat-card h3 {
          margin: 15px 0 5px;
          font-size: 15px;
        }

        .stat-number {
          margin: 0;
          font-size: 30px;
          font-weight: 700;
          color: #1769e0;
        }

        .stat-label {
          color: #8993a3;
          font-size: 12px;
        }

        .quick-actions,
        .recent-section {
          margin-top: 35px;
        }

        .quick-actions h2,
        .recent-section h2 {
          font-size: 20px;
          margin-bottom: 18px;
        }

        .action-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .action-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 22px;
          display: flex;
          gap: 16px;
          align-items: center;
          text-decoration: none;
          color: #172033;
          transition: 0.2s;
        }

        .action-card:hover {
          transform: translateY(-3px);
          border-color: #1769e0;
          box-shadow: 0 6px 18px rgba(20, 50, 90, 0.08);
        }

        .action-card > span {
          font-size: 30px;
        }

        .action-card h3 {
          margin: 0 0 5px;
          font-size: 16px;
        }

        .action-card p {
          margin: 0;
          color: #687386;
          font-size: 13px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .section-heading span {
          color: #8993a3;
          font-size: 13px;
        }

        .empty-state {
          background: white;
          border: 1px dashed #ccd5e2;
          border-radius: 12px;
          text-align: center;
          padding: 45px 20px;
        }

        .empty-state div {
          font-size: 35px;
        }

        .empty-state h3 {
          margin: 12px 0 6px;
        }

        .empty-state p {
          margin: 0;
          color: #687386;
          font-size: 14px;
        }

        @media (max-width: 900px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .action-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .dashboard {
            padding: 0 20px 30px;
          }

          .dashboard-header {
            margin: 0 -20px;
            padding: 0 20px;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}