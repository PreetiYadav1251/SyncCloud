
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import styles from "./page.module.css";

const stats = [
  {
    title: "Connected Accounts",
    value: "—",
    icon: "☁",
    color: "#1769e0",
  },
  {
    title: "Active Migrations",
    value: "—",
    icon: "⇄",
    color: "#8b5cf6",
  },
  {
    title: "Completed Migrations",
    value: "—",
    icon: "✓",
    color: "#16a34a",
  },
  {
    title: "Failed Migrations",
    value: "—",
    icon: "!",
    color: "#dc2626",
  },
];

export default function DashboardPage() {
  return (
    <div className={styles.layout}>

      <Sidebar />

      <main className={styles.main}>

        <header className={styles.header}>
          <h2>Dashboard</h2>
        </header>

        <section className={styles.welcome}>
          <h1>Welcome to SyncCloud</h1>
          <p>
            Manage your cloud accounts and migrations
            from one place.
          </p>
        </section>

        <section className={styles.statsGrid}>
          {stats.map((stat) => (
            <div
              key={stat.title}
              className={styles.statCard}
            >
              <span
                className={styles.statIcon}
                style={{ color: stat.color }}
                aria-hidden="true"
              >
                {stat.icon}
              </span>

              <h2>{stat.value}</h2>
              <p>{stat.title}</p>
            </div>
          ))}
        </section>

        <section className={styles.quickActions}>
          <h2>Quick Actions</h2>

          <div className={styles.actionGrid}>

            <Link
              href="/cloud-accounts"
              className={styles.actionCard}
            >
              <span aria-hidden="true">☁</span>
              <h3>Connect Cloud Account</h3>
              <p>Connect and manage your cloud storage.</p>
            </Link>

            <Link
              href="/migration"
              className={styles.actionCard}
            >
              <span aria-hidden="true">⇄</span>
              <h3>Start Migration</h3>
              <p>Transfer files between cloud accounts.</p>
            </Link>

            <Link
              href="/migration-history"
              className={styles.actionCard}
            >
              <span aria-hidden="true">◷</span>
              <h3>Migration History</h3>
              <p>Track and review previous migrations.</p>
            </Link>

          </div>
        </section>

        <section className={styles.recent}>
          <div className={styles.sectionHeader}>
            <h2>Recent Migrations</h2>

            <Link href="/migration-history">
              View All →
            </Link>
          </div>

          <div className={styles.emptyState}>
            <span aria-hidden="true">📁</span>
            <h3>Migration activity</h3>
            <p>
              Your migration information will appear here
              once the backend is connected.
            </p>
          </div>
        </section>

      </main>
    </div>
  );
}
