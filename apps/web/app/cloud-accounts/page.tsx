"use client";

import Link from "next/link";

export default function CloudAccountsPage() {
  return (
    <main className="cloud-page">

      {/* HEADER */}
      <header className="page-header">
        <div>
          <h1>☁️ Cloud Accounts</h1>
          <p>Connect and manage your cloud storage accounts.</p>
        </div>

        <Link href="/dashboard" className="back-btn">
          ← Dashboard
        </Link>
      </header>

      {/* SUMMARY */}
      <section className="summary-grid">

        <div className="summary-card">
          <span className="summary-icon">☁️</span>
          <div>
            <p>Total Accounts</p>
            <h2>0</h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">🟢</span>
          <div>
            <p>Connected</p>
            <h2>0</h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">⚠️</span>
          <div>
            <p>Needs Attention</p>
            <h2>0</h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">💾</span>
          <div>
            <p>Total Storage</p>
            <h2>0 GB</h2>
          </div>
        </div>

      </section>

      {/* CONNECT CLOUD */}
      <section className="connect-section">

        <div className="section-title">
          <div>
            <h2>Connect a Cloud</h2>
            <p>Select a cloud provider to connect with SyncCloud.</p>
          </div>
        </div>

        <div className="provider-grid">

          {/* AWS */}
          <div className="provider-card">
            <div className="provider-icon">🟠</div>

            <div className="provider-info">
              <h3>Amazon Web Services</h3>
              <p>AWS</p>
            </div>

            <button className="connect-btn">
              Connect
            </button>
          </div>

          {/* AZURE */}
          <div className="provider-card">
            <div className="provider-icon">🔵</div>

            <div className="provider-info">
              <h3>Microsoft Azure</h3>
              <p>Azure</p>
            </div>

            <button className="connect-btn">
              Connect
            </button>
          </div>

          {/* GOOGLE CLOUD */}
          <div className="provider-card">
            <div className="provider-icon">🟢</div>

            <div className="provider-info">
              <h3>Google Cloud</h3>
              <p>GCP</p>
            </div>

            <button className="connect-btn">
              Connect
            </button>
          </div>

        </div>

      </section>

      {/* CONNECTED ACCOUNTS */}
      <section className="accounts-section">

        <div className="section-title">
          <div>
            <h2>Connected Accounts</h2>
            <p>Your connected cloud accounts will appear here.</p>
          </div>
        </div>

        <div className="empty-state">

          <div className="empty-icon">☁️</div>

          <h3>No Cloud Accounts Connected</h3>

          <p>
            Connect your first cloud account to start managing
            and migrating your resources with SyncCloud.
          </p>

          <button className="empty-btn">
            Connect Cloud Account
          </button>

        </div>

      </section>

      {/* INFORMATION */}
      <section className="info-section">

        <div className="info-card">
          <span>🔐</span>

          <div>
            <h3>Secure Connections</h3>
            <p>
              Your cloud credentials will be handled securely
              when the backend integration is enabled.
            </p>
          </div>
        </div>

        <div className="info-card">
          <span>🔄</span>

          <div>
            <h3>Easy Migration</h3>
            <p>
              Connect multiple cloud providers and transfer
              resources between them from one platform.
            </p>
          </div>
        </div>

      </section>

      <style jsx>{`

        .cloud-page {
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
          justify-content: space-between;
          align-items: center;
        }

        .page-header h1 {
          margin: 0;
          font-size: 27px;
          color: #172033;
        }

        .page-header p {
          margin: 6px 0 0;
          color: #687386;
          font-size: 14px;
        }

        .back-btn {
          text-decoration: none;
          border: 1px solid #1769e0;
          color: #1769e0;
          padding: 9px 17px;
          border-radius: 7px;
          font-size: 14px;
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
          margin-top: 35px;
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

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 10px;
          background: #eef5ff;
          font-size: 22px;
        }

        .summary-card p {
          margin: 0 0 5px;
          color: #687386;
          font-size: 12px;
        }

        .summary-card h2 {
          margin: 0;
          font-size: 23px;
          color: #1769e0;
        }

        /* SECTION */

        .connect-section,
        .accounts-section {
          margin-top: 38px;
        }

        .section-title h2 {
          margin: 0;
          font-size: 21px;
        }

        .section-title p {
          margin: 6px 0 20px;
          color: #687386;
          font-size: 13px;
        }

        /* PROVIDERS */

        .provider-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .provider-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 22px;

          display: flex;
          align-items: center;
          gap: 15px;

          transition: 0.2s;
        }

        .provider-card:hover {
          border-color: #1769e0;
          transform: translateY(-3px);
          box-shadow: 0 7px 20px rgba(20, 50, 90, 0.08);
        }

        .provider-icon {
          width: 48px;
          height: 48px;

          display: flex;
          align-items: center;
          justify-content: center;

          background: #f1f5fa;
          border-radius: 10px;
          font-size: 23px;
        }

        .provider-info {
          flex: 1;
        }

        .provider-info h3 {
          margin: 0;
          font-size: 15px;
        }

        .provider-info p {
          margin: 4px 0 0;
          color: #8993a3;
          font-size: 12px;
        }

        .connect-btn {
          border: none;
          background: #1769e0;
          color: white;

          padding: 9px 14px;
          border-radius: 7px;

          font-size: 12px;
          font-weight: 600;

          cursor: pointer;
        }

        .connect-btn:hover {
          background: #0d58c5;
        }

        /* EMPTY STATE */

        .empty-state {
          background: white;
          border: 1px dashed #ccd5e2;
          border-radius: 12px;

          text-align: center;
          padding: 50px 25px;
        }

        .empty-icon {
          font-size: 42px;
        }

        .empty-state h3 {
          margin: 15px 0 7px;
          font-size: 18px;
        }

        .empty-state p {
          max-width: 550px;
          margin: 0 auto 20px;
          color: #687386;
          font-size: 13px;
          line-height: 1.6;
        }

        .empty-btn {
          border: none;
          background: #1769e0;
          color: white;

          padding: 10px 18px;
          border-radius: 7px;

          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }

        /* INFO */

        .info-section {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-top: 30px;
        }

        .info-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 22px;

          display: flex;
          gap: 15px;
        }

        .info-card > span {
          font-size: 25px;
        }

        .info-card h3 {
          margin: 0 0 6px;
          font-size: 15px;
        }

        .info-card p {
          margin: 0;
          color: #687386;
          font-size: 12px;
          line-height: 1.5;
        }

        /* RESPONSIVE */

        @media (max-width: 950px) {

          .summary-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .provider-grid {
            grid-template-columns: 1fr;
          }

        }

        @media (max-width: 600px) {

          .cloud-page {
            padding: 0 20px 40px;
          }

          .page-header {
            margin: 0 -20px;
            padding: 0 20px;
          }

          .page-header h1 {
            font-size: 21px;
          }

          .summary-grid {
            grid-template-columns: 1fr;
          }

          .info-section {
            grid-template-columns: 1fr;
          }

        }

      `}</style>

    </main>
  );
}