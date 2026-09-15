"use client";

import Link from "next/link";

const migrations = [
  {
    id: "MIG-001",
    source: "AWS",
    destination: "Azure",
    resource: "Files & Documents",
    type: "Copy",
    progress: 100,
    status: "Completed",
    date: "16 Sep 2026",
  },
  {
    id: "MIG-002",
    source: "Google Cloud",
    destination: "AWS",
    resource: "Cloud Storage",
    type: "Move",
    progress: 72,
    status: "In Progress",
    date: "16 Sep 2026",
  },
  {
    id: "MIG-003",
    source: "Azure",
    destination: "Google Cloud",
    resource: "Database",
    type: "Copy",
    progress: 100,
    status: "Completed",
    date: "15 Sep 2026",
  },
  {
    id: "MIG-004",
    source: "AWS",
    destination: "Google Cloud",
    resource: "Virtual Machines",
    type: "Move",
    progress: 35,
    status: "Failed",
    date: "14 Sep 2026",
  },
];

export default function MigrationHistoryPage() {
  return (
    <main className="history-page">

      {/* HEADER */}
      <header className="page-header">

        <div>
          <h1>📋 Migration History</h1>
          <p>
            Track and review your previous cloud migration activities.
          </p>
        </div>

        <Link href="/dashboard" className="back-btn">
          ← Dashboard
        </Link>

      </header>

      {/* SUMMARY */}
      <section className="summary-grid">

        <div className="summary-card">
          <span className="summary-icon">🔄</span>
          <div>
            <p>Total Migrations</p>
            <h2>4</h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">✅</span>
          <div>
            <p>Completed</p>
            <h2>2</h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">⏳</span>
          <div>
            <p>In Progress</p>
            <h2>1</h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">⚠️</span>
          <div>
            <p>Failed</p>
            <h2>1</h2>
          </div>
        </div>

      </section>

      {/* ACTION BAR */}
      <section className="toolbar">

        <div>
          <h2>All Migrations</h2>
          <p>View the status and details of your migrations.</p>
        </div>

        <Link href="/migration" className="new-migration-btn">
          + New Migration
        </Link>

      </section>

      {/* TABLE */}
      <section className="table-card">

        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>Migration ID</th>
                <th>Source</th>
                <th>Destination</th>
                <th>Resource</th>
                <th>Type</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>

              {migrations.map((migration) => (

                <tr key={migration.id}>

                  <td>
                    <strong>{migration.id}</strong>
                  </td>

                  <td>
                    <span className="cloud-name">
                      ☁️ {migration.source}
                    </span>
                  </td>

                  <td>
                    <span className="cloud-name">
                      ☁️ {migration.destination}
                    </span>
                  </td>

                  <td>{migration.resource}</td>

                  <td>
                    <span className="type-badge">
                      {migration.type}
                    </span>
                  </td>

                  <td>

                    <div className="progress-container">

                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${migration.progress}%`,
                          }}
                        ></div>
                      </div>

                      <span>{migration.progress}%</span>

                    </div>

                  </td>

                  <td>

                    <span
                      className={`status ${
                        migration.status === "Completed"
                          ? "completed"
                          : migration.status === "In Progress"
                          ? "in-progress"
                          : "failed"
                      }`}
                    >
                      <span className="status-dot"></span>
                      {migration.status}
                    </span>

                  </td>

                  <td>{migration.date}</td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </section>

      {/* MIGRATION DETAILS */}
      <section className="details-grid">

        <div className="detail-card">

          <span className="detail-icon">📊</span>

          <div>
            <h3>Track Progress</h3>
            <p>
              Monitor the progress of every migration from a single
              dashboard.
            </p>
          </div>

        </div>

        <div className="detail-card">

          <span className="detail-icon">🔍</span>

          <div>
            <h3>Review Migrations</h3>
            <p>
              Review source, destination and resource details for
              previous migrations.
            </p>
          </div>

        </div>

        <div className="detail-card">

          <span className="detail-icon">⚡</span>

          <div>
            <h3>Quick Retry</h3>
            <p>
              Failed migrations can later be retried directly from
              the migration history.
            </p>
          </div>

        </div>

      </section>

      <style jsx>{`

        .history-page {
          min-height: 100vh;
          background: #f5f8fc;
          color: #172033;
          padding: 0 50px 60px;
          font-family: Arial, sans-serif;
        }

        /* HEADER */

        .page-header {
          min-height: 90px;
          margin: 0 -50px;
          padding: 0 50px;

          background: white;
          border-bottom: 1px solid #e1e7ef;

          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .page-header h1 {
          margin: 0;
          font-size: 27px;
        }

        .page-header p {
          margin: 6px 0 0;
          color: #687386;
          font-size: 14px;
        }

        .back-btn {
          text-decoration: none;
          color: #1769e0;

          border: 1px solid #1769e0;
          border-radius: 7px;

          padding: 9px 17px;

          font-size: 13px;
          font-weight: 600;
        }

        .back-btn:hover {
          background: #1769e0;
          color: white;
        }

        /* SUMMARY */

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;

          margin-top: 30px;
        }

        .summary-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;

          padding: 20px;

          display: flex;
          align-items: center;
          gap: 15px;

          box-shadow: 0 3px 12px rgba(20, 50, 90, 0.04);
        }

        .summary-icon {
          width: 45px;
          height: 45px;

          border-radius: 10px;
          background: #eef5ff;

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 21px;
        }

        .summary-card p {
          margin: 0 0 5px;

          color: #687386;
          font-size: 12px;
        }

        .summary-card h2 {
          margin: 0;

          color: #1769e0;
          font-size: 23px;
        }

        /* TOOLBAR */

        .toolbar {
          margin-top: 35px;

          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .toolbar h2 {
          margin: 0;
          font-size: 21px;
        }

        .toolbar p {
          margin: 5px 0 0;

          color: #687386;
          font-size: 13px;
        }

        .new-migration-btn {
          text-decoration: none;

          background: #1769e0;
          color: white;

          padding: 11px 18px;
          border-radius: 7px;

          font-size: 13px;
          font-weight: 600;
        }

        .new-migration-btn:hover {
          background: #0d58c5;
        }

        /* TABLE */

        .table-card {
          margin-top: 20px;

          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;

          overflow: hidden;
          box-shadow: 0 3px 12px rgba(20, 50, 90, 0.04);
        }

        .table-wrapper {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;

          min-width: 1050px;
        }

        th {
          background: #f8fafc;

          color: #687386;

          font-size: 11px;
          font-weight: 700;

          text-align: left;

          padding: 15px 16px;

          border-bottom: 1px solid #e5eaf0;
        }

        td {
          padding: 17px 16px;

          font-size: 12px;

          border-bottom: 1px solid #edf1f5;

          white-space: nowrap;
        }

        tbody tr:hover {
          background: #fbfdff;
        }

        td strong {
          color: #1769e0;
        }

        .cloud-name {
          font-weight: 600;
        }

        /* TYPE */

        .type-badge {
          background: #f0f4fa;
          color: #526176;

          padding: 5px 9px;

          border-radius: 5px;

          font-size: 10px;
          font-weight: 600;
        }

        /* PROGRESS */

        .progress-container {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .progress-bar {
          width: 80px;
          height: 6px;

          background: #e6ebf2;

          border-radius: 10px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: #1769e0;

          border-radius: 10px;
        }

        .progress-container > span {
          font-size: 10px;
          color: #687386;
        }

        /* STATUS */

        .status {
          display: inline-flex;
          align-items: center;
          gap: 6px;

          padding: 5px 9px;

          border-radius: 20px;

          font-size: 10px;
          font-weight: 600;
        }

        .status-dot {
          width: 6px;
          height: 6px;

          border-radius: 50%;
          display: inline-block;
        }

        .completed {
          background: #eaf8ef;
          color: #23834b;
        }

        .completed .status-dot {
          background: #23834b;
        }

        .in-progress {
          background: #fff6df;
          color: #a56b00;
        }

        .in-progress .status-dot {
          background: #a56b00;
        }

        .failed {
          background: #fff0f0;
          color: #c03939;
        }

        .failed .status-dot {
          background: #c03939;
        }

        /* DETAILS */

        .details-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);

          gap: 18px;

          margin-top: 25px;
        }

        .detail-card {
          background: white;

          border: 1px solid #e2e8f0;
          border-radius: 11px;

          padding: 20px;

          display: flex;
          gap: 13px;
        }

        .detail-icon {
          font-size: 24px;
        }

        .detail-card h3 {
          margin: 0 0 6px;

          font-size: 13px;
        }

        .detail-card p {
          margin: 0;

          color: #687386;
          font-size: 11px;
          line-height: 1.5;
        }

        /* RESPONSIVE */

        @media (max-width: 950px) {

          .history-page {
            padding: 0 20px 40px;
          }

          .page-header {
            margin: 0 -20px;
            padding: 0 20px;
          }

          .summary-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .details-grid {
            grid-template-columns: 1fr;
          }

        }

        @media (max-width: 600px) {

          .summary-grid {
            grid-template-columns: 1fr;
          }

          .toolbar {
            align-items: flex-start;
            flex-direction: column;
            gap: 15px;
          }

        }

      `}</style>

    </main>
  );
}