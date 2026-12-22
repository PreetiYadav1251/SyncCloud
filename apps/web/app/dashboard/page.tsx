// "use client";

// import { useEffect, useState } from "react";
// import Link from "next/link";
// import Sidebar from "../components/Sidebar";
// import styles from "./page.module.css";

// const API_URL =
//   process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// // Temporary account ID for your connected Google Drive account.
// const GOOGLE_ACCOUNT_ID =
//   "4e7ff0cd-797b-4ed9-9898-5562a9c2c9dd";

// type DriveFile = {
//   id: string;
//   provider_file_id: string;
//   file_name: string;
//   mime_type: string;
//   file_size: number | null;
//   is_folder: boolean;
//   parent_file_id: string | null;
//   web_url: string | null;
// };

// type DriveResponse = {
//   success: boolean;
//   message: string;
//   total_files: number;
//   files: DriveFile[];
// };

// const stats = [
//   {
//     title: "Connected Accounts",
//     value: "1",
//     icon: "☁",
//     color: "#1769e0",
//   },
//   {
//     title: "Active Migrations",
//     value: "0",
//     icon: "⇄",
//     color: "#8b5cf6",
//   },
//   {
//     title: "Completed Migrations",
//     value: "0",
//     icon: "✓",
//     color: "#16a34a",
//   },
//   {
//     title: "Failed Migrations",
//     value: "0",
//     icon: "!",
//     color: "#dc2626",
//   },
// ];

// function formatFileSize(size: number | null) {
//   if (size === null || size === undefined) return "—";
//   if (size === 0) return "0 B";

//   const units = ["B", "KB", "MB", "GB", "TB"];
//   const index = Math.floor(Math.log(size) / Math.log(1024));

//   return `${(size / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
// }

// function getFileIcon(file: DriveFile) {
//   if (file.is_folder) return "📁";

//   if (file.mime_type?.startsWith("image/")) return "🖼️";
//   if (file.mime_type?.startsWith("video/")) return "🎬";
//   if (file.mime_type?.startsWith("audio/")) return "🎵";
//   if (file.mime_type?.includes("pdf")) return "📕";
//   if (file.mime_type?.includes("spreadsheet")) return "📊";
//   if (file.mime_type?.includes("document")) return "📄";

//   return "📃";
// }

// export default function DashboardPage() {
//   const [files, setFiles] = useState<DriveFile[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [currentFolder, setCurrentFolder] = useState<string | null>(null);
//   const [folderHistory, setFolderHistory] = useState<
//     { id: string | null; name: string }[]
//   >([{ id: null, name: "My Drive" }]);

//   async function fetchDriveFiles() {
//     try {
//       setLoading(true);
//       setError("");

//       const response = await fetch(
//         `${API_URL}/cloud-accounts/${GOOGLE_ACCOUNT_ID}/files`,
//         { cache: "no-store" }
//       );

//       if (!response.ok) {
//         throw new Error(`Server error: ${response.status}`);
//       }

//       const data: DriveResponse = await response.json();

//       if (!data.success) {
//         throw new Error(data.message || "Unable to fetch Google Drive files.");
//       }

//       setFiles(data.files || []);
//     } catch (err) {
//       setError(
//         err instanceof Error
//           ? err.message
//           : "Unable to connect to the backend."
//       );
//     } finally {
//       setLoading(false);
//     }
//   }

//   useEffect(() => {
//     fetchDriveFiles();
//   }, []);

//   const visibleFiles = files.filter(
//     (file) => file.parent_file_id === currentFolder
//   );

//   function openFolder(folder: DriveFile) {
//     setCurrentFolder(folder.id);

//     setFolderHistory((previous) => [
//       ...previous,
//       { id: folder.id, name: folder.file_name },
//     ]);
//   }

//   function navigateToFolder(index: number) {
//     const newHistory = folderHistory.slice(0, index + 1);

//     setFolderHistory(newHistory);
//     setCurrentFolder(newHistory[newHistory.length - 1]?.id ?? null);
//   }

//   return (
//     <div className={styles.layout}>
//       <Sidebar />

//       <main className={styles.main}>
//         <header className={styles.header}>
//           <div>
//             <h1>Dashboard</h1>
//             <p>Manage your cloud storage and migrations.</p>
//           </div>
//           <Link href="/migration" className={styles.primaryButton}>
//             + New Migration
//           </Link>
//         </header>

//         <section className={styles.welcome}>
//           <div>
//             <h2>Welcome to SyncCloud</h2>
//             <p>Your clouds. One place. Connect, browse and migrate your data.</p>
//           </div>
//           <Link href="/cloud-accounts" className={styles.welcomeLink}>
//             Manage cloud accounts →
//           </Link>
//         </section>

//         <section aria-label="Migration overview">
//           <div className={styles.sectionHeader}>
//             <h2>Overview</h2>
//             <span className={styles.muted}>Preview counts · live totals pending</span>
//           </div>
//           <div className={styles.statsGrid}>
//             {stats.map((stat) => (
//               <div key={stat.title} className={styles.statCard}>
//                 <span
//                   className={styles.statIcon}
//                   style={{ color: stat.color, backgroundColor: stat.color + "14" }}
//                   aria-hidden="true"
//                 >
//                   {stat.icon}
//                 </span>
//                 <h3>{stat.value}</h3>
//                 <p>{stat.title}</p>
//               </div>
//             ))}
//           </div>
//         </section>

//         <section className={styles.quickActions}>
//           <h2>Quick Actions</h2>
//           <div className={styles.actionGrid}>
//             <Link href="/cloud-accounts" className={styles.actionCard}>
//               <span aria-hidden="true">☁</span>
//               <div>
//                 <h3>Connect Cloud Account</h3>
//                 <p>Connect and manage your cloud storage.</p>
//               </div>
//               <span className={styles.actionArrow} aria-hidden="true">→</span>
//             </Link>

//             <Link href="/migration" className={styles.actionCard}>
//               <span aria-hidden="true">⇄</span>
//               <div>
//                 <h3>Start Migration</h3>
//                 <p>Transfer files between cloud accounts.</p>
//               </div>
//               <span className={styles.actionArrow} aria-hidden="true">→</span>
//             </Link>

//             <Link href="/migration-history" className={styles.actionCard}>
//               <span aria-hidden="true">◷</span>
//               <div>
//                 <h3>Migration History</h3>
//                 <p>Track and review previous migrations.</p>
//               </div>
//               <span className={styles.actionArrow} aria-hidden="true">→</span>
//             </Link>
//           </div>
//         </section>

//         <section className={styles.recent} aria-busy={loading}>
//           <div className={styles.sectionHeader}>
//             <div>
//               <h2>Google Drive Files</h2>
//               <p className={styles.sectionDescription}>Browse your configured Google Drive account.</p>
//             </div>
//             <button
//               type="button"
//               className={styles.secondaryButton}
//               onClick={fetchDriveFiles}
//               disabled={loading}
//             >
//               {loading ? "Loading..." : "↻ Refresh"}
//             </button>
//           </div>

//           <div className={styles.fileToolbar}>
//             <nav className={styles.breadcrumbs} aria-label="Current folder">
//               {folderHistory.map((folder, index) => (
//                 <span className={styles.crumb} key={`${folder.id}-${index}`}>
//                   {index > 0 && <span aria-hidden="true">/</span>}
//                   <button
//                     type="button"
//                     className={styles.crumbButton}
//                     onClick={() => navigateToFolder(index)}
//                     aria-current={index === folderHistory.length - 1 ? "location" : undefined}
//                   >
//                     {folder.name}
//                   </button>
//                 </span>
//               ))}
//             </nav>
//             {!loading && !error && (
//               <span className={styles.muted}>{visibleFiles.length} items</span>
//             )}
//           </div>

//           {loading && (
//             <div className={styles.emptyState} role="status">
//               <span className={styles.spinner} aria-hidden="true" />
//               <p>Loading your Google Drive files...</p>
//             </div>
//           )}

//           {!loading && error && (
//             <div className={styles.emptyState} role="alert">
//               <span className={styles.errorIcon} aria-hidden="true">!</span>
//               <h3>Unable to load Google Drive files</h3>
//               <p>{error}</p>
//               <button type="button" className={styles.secondaryButton} onClick={fetchDriveFiles}>
//                 Try Again
//               </button>
//             </div>
//           )}

//           {!loading && !error && (
//             visibleFiles.length === 0 ? (
//               <div className={styles.emptyState}>
//                 <span className={styles.emptyIcon} aria-hidden="true">📁</span>
//                 <h3>This folder is empty</h3>
//                 <p>No files or folders were found here.</p>
//               </div>
//             ) : (
//               <div className={styles.tableWrapper}>
//                 <table className={styles.fileTable} aria-label="Google Drive files">
//                   <thead>
//                     <tr>
//                       <th scope="col">Name</th>
//                       <th scope="col">Type</th>
//                       <th scope="col">Size</th>
//                       <th scope="col">Action</th>
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {visibleFiles.map((file) => (
//                       <tr key={file.id}>
//                         <td>
//                           <div className={styles.fileName}>
//                             <span className={styles.fileIcon} aria-hidden="true">{getFileIcon(file)}</span>
//                             {file.is_folder ? (
//                               <button
//                                 type="button"
//                                 className={styles.folderButton}
//                                 onClick={() => openFolder(file)}
//                               >
//                                 {file.file_name}
//                               </button>
//                             ) : (
//                               <span>{file.file_name}</span>
//                             )}
//                           </div>
//                         </td>
//                         <td className={styles.fileType}>{file.is_folder ? "Folder" : file.mime_type}</td>
//                         <td className={styles.fileSize}>{file.is_folder ? "—" : formatFileSize(file.file_size)}</td>
//                         <td>
//                           {!file.is_folder && file.web_url && (
//                             <a
//                               className={styles.openLink}
//                               href={file.web_url}
//                               target="_blank"
//                               rel="noopener noreferrer"
//                               aria-label={`Open ${file.file_name} in a new tab`}
//                             >
//                               Open ↗
//                             </a>
//                           )}
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             )
//           )}
//         </section>

//         <section className={styles.recent}>
//           <div className={styles.sectionHeader}>
//             <div>
//               <h2>Recent Migrations</h2>
//               <p className={styles.sectionDescription}>Keep track of your migration activity.</p>
//             </div>
//             <Link href="/migration-history" className={styles.textLink}>View All →</Link>
//           </div>
//           <div className={styles.emptyState}>
//             <span className={styles.emptyIcon} aria-hidden="true">⇄</span>
//             <h3>Live migration activity is not connected yet</h3>
//             <p>Migration records will appear here when the history API is integrated.</p>
//           </div>
//         </section>
//       </main>
//     </div>
//   );
// }



"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import styles from "./page.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Account = { id: string; provider: string; account_email: string; account_name: string };
const providerName = (p: string) => p === "dropbox" ? "Dropbox" : "Google Drive";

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
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");
  const [accountError, setAccountError] = useState("");
  const account = accounts.find(a => a.id === accountId);
  const provider = account ? providerName(account.provider) : "Cloud";
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [accountRefresh, setAccountRefresh] = useState(0);
  const [error, setError] = useState("");
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [folderHistory, setFolderHistory] = useState<
    { id: string | null; name: string }[]
  >([{ id: null, name: "My Drive" }]);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/cloud-accounts`, { cache: "no-store" })
      .then(async r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(data => { if (!active) return; const list: Account[] = (data.accounts || []).filter((a: Account) => ["google_drive", "dropbox"].includes(a.provider)); setAccounts(list); setAccountId(previous => list.some(a => a.id === previous) ? previous : (list[0]?.id || "")); setLoading(false); setAccountError(""); })
      .catch(e => { if (active) { setAccountError(e.message); setLoading(false); } });
    return () => { active = false; };
  }, [accountRefresh]);

  const [refresh, setRefresh] = useState(0);
  const fetchDriveFiles = useCallback(() => setRefresh(n => n + 1), []);
  useEffect(() => {
    if (!accountId) return;
    const controller = new AbortController();
    setLoading(true); setError(""); setFiles([]);
    setCurrentFolder(null); setFolderHistory([{ id: null, name: provider }]);
    fetch(`${API_URL}/cloud-accounts/${encodeURIComponent(accountId)}/files`, { cache: "no-store", signal: controller.signal })
      .then(async r => { const data = await r.json(); if (!r.ok || !data.success) throw new Error(typeof data.detail === "string" ? data.detail : data.message || `HTTP ${r.status}`); return data; })
      .then((data: DriveResponse) => { if (!controller.signal.aborted) setFiles(data.files || []); })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [accountId, provider, refresh]);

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

  // function navigateToFolder(index: number) {
  //   const newHistory = folderHistory.slice(0, index + 1);

  //   setFolderHistory(newHistory);
  //   setCurrentFolder(newHistory[newHistory.length - 1].id);
  // }

  


  function navigateToFolder(index: number) {
    const newHistory = folderHistory.slice(0, index + 1);

    const targetFolder = newHistory[newHistory.length - 1];

    if (!targetFolder) {
        return;
    }

    setFolderHistory(newHistory);
    setCurrentFolder(targetFolder.id);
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

              <h2>{stat.title === "Connected Accounts" ? accounts.length : "—"}</h2>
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
            <h2>{provider} Files</h2>

            <button
              type="button"
              onClick={fetchDriveFiles}
              disabled={loading || !accountId}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
            <a href={`${API_URL}/auth/google/login`}>Connect Google Drive</a>
            <a href={`${API_URL}/auth/dropbox/login`}>Connect Dropbox</a>
            <button type="button" onClick={() => setAccountRefresh(n => n + 1)}>Reload accounts</button>
            <label>Account: <select value={accountId} onChange={e => { setFiles([]); setLoading(true); setAccountId(e.target.value); }}>
              {!accounts.length && <option value="">No connected accounts</option>}
              {accounts.map(a => <option key={a.id} value={a.id}>{providerName(a.provider)} — {a.account_email}</option>)}
            </select></label>
          </div>
          {accountError && <p role="alert">{accountError}</p>}
          {!accountId && !loading && <p>Connect an account, then return here and refresh the browser.</p>}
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
              <p>Loading your {provider} files...</p>
            </div>
          )}

          {!loading && error && (
            <div className={styles.emptyState}>
              <h3>Unable to load {provider} files</h3>
              <p>{error}</p>
              <button type="button" onClick={fetchDriveFiles}>
                Try Again
              </button>
            </div>
          )}

          {accountId && !loading && !error && (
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