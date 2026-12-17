
// import Link from "next/link";
// import Sidebar from "../components/Sidebar";
// import styles from "./page.module.css";

// const stats = [
//   {
//     title: "Connected Accounts",
//     value: "—",
//     icon: "☁",
//     color: "#1769e0",
//   },
//   {
//     title: "Active Migrations",
//     value: "—",
//     icon: "⇄",
//     color: "#8b5cf6",
//   },
//   {
//     title: "Completed Migrations",
//     value: "—",
//     icon: "✓",
//     color: "#16a34a",
//   },
//   {
//     title: "Failed Migrations",
//     value: "—",
//     icon: "!",
//     color: "#dc2626",
//   },
// ];

// export default function DashboardPage() {
//   return (
//     <div className={styles.layout}>

//       <Sidebar />

//       <main className={styles.main}>

//         <header className={styles.header}>
//           <h2>Dashboard</h2>
//         </header>

//         <section className={styles.welcome}>
//           <h1>Welcome to SyncCloud</h1>
//           <p>
//             Manage your cloud accounts and migrations
//             from one place.
//           </p>
//         </section>

//         <section className={styles.statsGrid}>
//           {stats.map((stat) => (
//             <div
//               key={stat.title}
//               className={styles.statCard}
//             >
//               <span
//                 className={styles.statIcon}
//                 style={{ color: stat.color }}
//                 aria-hidden="true"
//               >
//                 {stat.icon}
//               </span>

//               <h2>{stat.value}</h2>
//               <p>{stat.title}</p>
//             </div>
//           ))}
//         </section>

//         <section className={styles.quickActions}>
//           <h2>Quick Actions</h2>

//           <div className={styles.actionGrid}>

//             <Link
//               href="/cloud-accounts"
//               className={styles.actionCard}
//             >
//               <span aria-hidden="true">☁</span>
//               <h3>Connect Cloud Account</h3>
//               <p>Connect and manage your cloud storage.</p>
//             </Link>

//             <Link
//               href="/migration"
//               className={styles.actionCard}
//             >
//               <span aria-hidden="true">⇄</span>
//               <h3>Start Migration</h3>
//               <p>Transfer files between cloud accounts.</p>
//             </Link>

//             <Link
//               href="/migration-history"
//               className={styles.actionCard}
//             >
//               <span aria-hidden="true">◷</span>
//               <h3>Migration History</h3>
//               <p>Track and review previous migrations.</p>
//             </Link>

//           </div>
//         </section>

//         <section className={styles.recent}>
//           <div className={styles.sectionHeader}>
//             <h2>Recent Migrations</h2>

//             <Link href="/migration-history">
//               View All →
//             </Link>
//           </div>

//           <div className={styles.emptyState}>
//             <span aria-hidden="true">📁</span>
//             <h3>Migration activity</h3>
//             <p>
//               Your migration information will appear here
//               once the backend is connected.
//             </p>
//           </div>
//         </section>

//       </main>
//     </div>
//   );
// }




"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import styles from "./page.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Temporary account ID for your connected Google Drive account.
const GOOGLE_ACCOUNT_ID =
  "4e7ff0cd-797b-4ed9-9898-5562a9c2c9dd";

type DriveFile = {
  id: string;
  provider_file_id: string;
  file_name: string;
  mime_type: string;
  file_size: number | null;
  is_folder: boolean;
  parent_file_id: string | null;
  web_url: string | null;
};

type DriveResponse = {
  success: boolean;
  message: string;
  total_files: number;
  files: DriveFile[];
};

const stats = [
  {
    title: "Connected Accounts",
    value: "1",
    icon: "☁",
    color: "#1769e0",
  },
  {
    title: "Active Migrations",
    value: "0",
    icon: "⇄",
    color: "#8b5cf6",
  },
  {
    title: "Completed Migrations",
    value: "0",
    icon: "✓",
    color: "#16a34a",
  },
  {
    title: "Failed Migrations",
    value: "0",
    icon: "!",
    color: "#dc2626",
  },
];

function formatFileSize(size: number | null) {
  if (size === null || size === undefined) return "—";
  if (size === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.floor(Math.log(size) / Math.log(1024));

  return `${(size / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function getFileIcon(file: DriveFile) {
  if (file.is_folder) return "📁";

  if (file.mime_type?.startsWith("image/")) return "🖼️";
  if (file.mime_type?.startsWith("video/")) return "🎬";
  if (file.mime_type?.startsWith("audio/")) return "🎵";
  if (file.mime_type?.includes("pdf")) return "📕";
  if (file.mime_type?.includes("spreadsheet")) return "📊";
  if (file.mime_type?.includes("document")) return "📄";

  return "📃";
}

export default function DashboardPage() {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [folderHistory, setFolderHistory] = useState<
    { id: string | null; name: string }[]
  >([{ id: null, name: "My Drive" }]);

  async function fetchDriveFiles() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/cloud-accounts/${GOOGLE_ACCOUNT_ID}/files`,
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data: DriveResponse = await response.json();

      if (!data.success) {
        throw new Error(data.message || "Unable to fetch Google Drive files.");
      }

      setFiles(data.files || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDriveFiles();
  }, []);

  const visibleFiles = files.filter(
    (file) => file.parent_file_id === currentFolder
  );

  function openFolder(folder: DriveFile) {
    setCurrentFolder(folder.id);

    setFolderHistory((previous) => [
      ...previous,
      { id: folder.id, name: folder.file_name },
    ]);
  }

  function navigateToFolder(index: number) {
    const newHistory = folderHistory.slice(0, index + 1);

    setFolderHistory(newHistory);
    setCurrentFolder(newHistory[newHistory.length - 1].id);
  }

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
            Manage your cloud accounts and migrations from one place.
          </p>
        </section>

        <section className={styles.statsGrid}>
          {stats.map((stat) => (
            <div key={stat.title} className={styles.statCard}>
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
            <Link href="/cloud-accounts" className={styles.actionCard}>
              <span aria-hidden="true">☁</span>
              <h3>Connect Cloud Account</h3>
              <p>Connect and manage your cloud storage.</p>
            </Link>

            <Link href="/migration" className={styles.actionCard}>
              <span aria-hidden="true">⇄</span>
              <h3>Start Migration</h3>
              <p>Transfer files between cloud accounts.</p>
            </Link>

            <Link href="/migration-history" className={styles.actionCard}>
              <span aria-hidden="true">◷</span>
              <h3>Migration History</h3>
              <p>Track and review previous migrations.</p>
            </Link>
          </div>
        </section>

        {/* Google Drive Files */}
        <section className={styles.recent}>
          <div className={styles.sectionHeader}>
            <h2>Google Drive Files</h2>

            <button
              type="button"
              onClick={fetchDriveFiles}
              disabled={loading}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div style={{ marginBottom: "16px" }}>
            {folderHistory.map((folder, index) => (
              <span key={`${folder.id}-${index}`}>
                {index > 0 && " / "}

                <button
                  type="button"
                  onClick={() => navigateToFolder(index)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#1769e0",
                    fontWeight: 600,
                  }}
                >
                  {folder.name}
                </button>
              </span>
            ))}
          </div>

          {loading && (
            <div className={styles.emptyState}>
              <p>Loading your Google Drive files...</p>
            </div>
          )}

          {!loading && error && (
            <div className={styles.emptyState}>
              <h3>Unable to load Google Drive files</h3>
              <p>{error}</p>
              <button type="button" onClick={fetchDriveFiles}>
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && (
            <>
              <p style={{ marginBottom: "12px" }}>
                {visibleFiles.length} items
              </p>

              {visibleFiles.length === 0 ? (
                <div className={styles.emptyState}>
                  <span aria-hidden="true">📁</span>
                  <h3>This folder is empty</h3>
                  <p>No files or folders were found here.</p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr>
                        <th style={{ padding: "12px" }}>Name</th>
                        <th style={{ padding: "12px" }}>Type</th>
                        <th style={{ padding: "12px" }}>Size</th>
                        <th style={{ padding: "12px" }}>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {visibleFiles.map((file) => (
                        <tr key={file.id}>
                          <td style={{ padding: "12px" }}>
                            <span style={{ marginRight: "10px" }}>
                              {getFileIcon(file)}
                            </span>

                            {file.is_folder ? (
                              <button
                                type="button"
                                onClick={() => openFolder(file)}
                                style={{
                                  background: "none",
                                  border: "none",
                                  cursor: "pointer",
                                  fontWeight: 600,
                                }}
                              >
                                {file.file_name}
                              </button>
                            ) : (
                              file.file_name
                            )}
                          </td>

                          <td style={{ padding: "12px" }}>
                            {file.is_folder ? "Folder" : file.mime_type}
                          </td>

                          <td style={{ padding: "12px" }}>
                            {file.is_folder ? "—" : formatFileSize(file.file_size)}
                          </td>

                          <td style={{ padding: "12px" }}>
                            {!file.is_folder && file.web_url && (
                              <a
                                href={file.web_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Open
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
