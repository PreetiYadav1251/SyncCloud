
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Sidebar.module.css";

const navigation = [
  {
    name: "Dashboard",
    icon: "▦",
    href: "/dashboard",
  },
  {
    name: "Cloud Accounts",
    icon: "☁",
    href: "/cloud-accounts",
  },
  {
    name: "New Migration",
    icon: "⇄",
    href: "/migration",
  },
  {
    name: "Migration History",
    icon: "◷",
    href: "/migration-history",
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>

      <Link href="/" className={styles.brand}>
        <span className={styles.logoIcon}>☁</span>
        <span>SyncCloud</span>
      </Link>

      <nav className={styles.navigation}>
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={
              pathname === item.href ? "page" : undefined
            }
            className={`${styles.navItem} ${
              pathname === item.href ? styles.active : ""
            }`}
          >
            <span className={styles.icon} aria-hidden="true">
              {item.icon}
            </span>

            <span>{item.name}</span>
          </Link>
        ))}
      </nav>

      <div className={styles.bottom}>
        <Link href="/" className={styles.homeLink}>
          ← Back to Home
        </Link>
      </div>

    </aside>
  );
}
