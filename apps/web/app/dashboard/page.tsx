// // "use client";

// // import { useEffect, useState } from "react";
// // import Link from "next/link";
// // import Sidebar from "../components/Sidebar";
// // import styles from "./page.module.css";

// // const API_URL = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
// // type Account = { id: string; provider: string; account_email: string; account_name: string };
// // type DriveFile = {
// //   id: string;
// //   provider_file_id: string;
// //   file_name: string;
// //   mime_type: string;
// //   file_size: number | null;
// //   is_folder: boolean;
// //   parent_file_id: string | null;
// //   web_url: string | null;
// // };
// // type DriveResponse = { success: boolean; message?: string; total_files: number; files: DriveFile[] };
// // type Stats = { total: number; completed: number; partial: number; failed: number; running: number; interrupted: number };
// // type Job = {
// //   id: string;
// //   source_provider: string;
// //   destination_provider: string;
// //   source_email: string;
// //   destination_email: string;
// //   status: string;
// //   total_files: number;
// //   successful_files: number;
// //   failed_files: number;
// //   total_bytes: number;
// //   started_at: string;
// // };
// // type FileResult = { accountId: string; revision: number; files: DriveFile[]; error: string };

// // const providerName = (p: string) => p === "dropbox" ? "Dropbox" : p === "google_drive" ? "Google Drive" : p;
// // const statusLabel = (s: string) => ({
// //   completed: "Completed", partial: "Partial success", failed: "Failed",
// //   running: "Running / unconfirmed", interrupted: "Interrupted",
// // } as Record<string, string>)[s] || s;
// // const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";
// // const metric = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 ? n.toLocaleString() : "—";
// // const date = (s: string) => Number.isFinite(Date.parse(s)) ? new Date(s).toLocaleString() : "Not available";

// // async function get<T>(path: string, signal: AbortSignal): Promise<T> {
// //   const response = await fetch(API_URL + path, { cache: "no-store", signal });
// //   const data = await response.json().catch(() => null);
// //   if (!response.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `HTTP ${response.status}`);
// //   if (data === null) throw new Error("Invalid API response");
// //   return data;
// // }

// // function formatFileSize(size: number | null) {
// //   if (size == null || !Number.isFinite(size) || size < 0) return "—";
// //   if (size === 0) return "0 B";
// //   const units = ["B", "KB", "MB", "GB", "TB"];
// //   const index = Math.max(0, Math.min(units.length - 1, Math.floor(Math.log(size) / Math.log(1024))));
// //   return `${(size / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
// // }

// // function getFileIcon(file: DriveFile) {
// //   if (file.is_folder) return "📁";
// //   if (file.mime_type?.startsWith("image/")) return "🖼️";
// //   if (file.mime_type?.startsWith("video/")) return "🎬";
// //   if (file.mime_type?.startsWith("audio/")) return "🎵";
// //   if (file.mime_type?.includes("pdf")) return "📕";
// //   if (file.mime_type?.includes("spreadsheet")) return "📊";
// //   if (file.mime_type?.includes("document")) return "📄";
// //   return "📃";
// // }

// // function badgeClass(status: string) {
// //   if (status === "completed") return styles.successBadge;
// //   if (status === "failed") return styles.failedBadge;
// //   if (status === "partial" || status === "interrupted") return styles.warningBadge;
// //   return styles.neutralBadge;
// // }

// // export default function DashboardPage() {
// //   const [accounts, setAccounts] = useState<Account[]>([]);
// //   const [accountId, setAccountId] = useState("");
// //   const [accountLoading, setAccountLoading] = useState(true);
// //   const [accountError, setAccountError] = useState("");
// //   const [accountRefresh, setAccountRefresh] = useState(0);
// //   const [fileRefresh, setFileRefresh] = useState(0);
// //   const [fileResult, setFileResult] = useState<FileResult | null>(null);
// //   const [currentFolder, setCurrentFolder] = useState<string | null>(null);
// //   const [folderHistory, setFolderHistory] = useState<{ id: string | null; name: string }[]>([{ id: null, name: "My Drive" }]);

// //   const [migrationStats, setMigrationStats] = useState<Stats | null>(null);
// //   const [statsLoading, setStatsLoading] = useState(true);
// //   const [statsError, setStatsError] = useState("");
// //   const [jobs, setJobs] = useState<Job[]>([]);
// //   const [historyLoading, setHistoryLoading] = useState(true);
// //   const [historyError, setHistoryError] = useState("");
// //   const [overviewRefresh, setOverviewRefresh] = useState(0);

// //   const account = accounts.find(a => a.id === accountId);
// //   const provider = account ? providerName(account.provider) : "Cloud";

// //   useEffect(() => {
// //     const c = new AbortController();
// //     get<{ accounts: Account[] }>("/cloud-accounts", c.signal)
// //       .then(data => {
// //         if (!Array.isArray(data.accounts)) throw new Error("Invalid account response");
// //         if (c.signal.aborted) return;
// //         const list = data.accounts.filter(a => ["google_drive", "dropbox"].includes(a.provider));
// //         setAccounts(list);
// //         setAccountId(previous => list.some(a => a.id === previous) ? previous : (list[0]?.id || ""));
// //       })
// //       .catch(e => { if (!c.signal.aborted) setAccountError(errorText(e)); })
// //       .finally(() => { if (!c.signal.aborted) setAccountLoading(false); });
// //     return () => c.abort();
// //   }, [accountRefresh]);

// //   useEffect(() => {
// //     if (!accountId) return;
// //     const c = new AbortController();
// //     get<DriveResponse>(`/cloud-accounts/${encodeURIComponent(accountId)}/files`, c.signal)
// //       .then(data => {
// //         if (!data.success) throw new Error(data.message || "File listing failed");
// //         if (!Array.isArray(data.files)) throw new Error("Invalid file response");
// //         if (c.signal.aborted) return;
// //         setFileResult({ accountId, revision: fileRefresh, files: data.files, error: "" });
// //         setCurrentFolder(null);
// //         setFolderHistory([{ id: null, name: provider }]);
// //       })
// //       .catch(e => {
// //         if (!c.signal.aborted) setFileResult({ accountId, revision: fileRefresh, files: [], error: errorText(e) });
// //       });
// //     return () => c.abort();
// //   }, [accountId, provider, fileRefresh]);

// //   useEffect(() => {
// //     const c = new AbortController();
// //     get<Stats>("/migration-history/stats", c.signal)
// //       .then(data => {
// //         const keys: (keyof Stats)[] = ["total", "completed", "partial", "failed", "running", "interrupted"];
// //         if (!keys.every(k => typeof data[k] === "number" && Number.isFinite(data[k]) && data[k] >= 0)) throw new Error("Invalid migration statistics");
// //         if (!c.signal.aborted) setMigrationStats(data);
// //       })
// //       .catch(e => { if (!c.signal.aborted) setStatsError(errorText(e)); })
// //       .finally(() => { if (!c.signal.aborted) setStatsLoading(false); });
// //     get<{ migrations: Job[] }>("/migration-history", c.signal)
// //       .then(data => {
// //         if (!Array.isArray(data.migrations)) throw new Error("Invalid history response");
// //         if (!c.signal.aborted) setJobs(data.migrations);
// //       })
// //       .catch(e => { if (!c.signal.aborted) setHistoryError(errorText(e)); })
// //       .finally(() => { if (!c.signal.aborted) setHistoryLoading(false); });
// //     return () => c.abort();
// //   }, [overviewRefresh]);

// //   function reloadAccounts() {
// //     setAccountLoading(true);
// //     setAccountError("");
// //     setAccountRefresh(n => n + 1);
// //     setFileRefresh(n => n + 1);
// //   }

// //   function refreshOverview() {
// //     reloadAccounts();
// //     setStatsLoading(true);
// //     setHistoryLoading(true);
// //     setStatsError("");
// //     setHistoryError("");
// //     setOverviewRefresh(n => n + 1);
// //   }

// //   function chooseAccount(id: string) {
// //     setAccountId(id);
// //     setFileResult(null);
// //     setCurrentFolder(null);
// //     setFolderHistory([{ id: null, name: "Cloud" }]);
// //   }

// //   const currentResult = fileResult && fileResult.accountId === accountId && fileResult.revision === fileRefresh ? fileResult : null;
// //   const loadingFiles = Boolean(accountId) && !currentResult;
// //   const files = currentResult?.files ?? [];
// //   const visibleFiles = files.filter(file => file.parent_file_id === currentFolder);
// //   const migrationReady = !statsLoading && !statsError && migrationStats !== null;
// //   const statCards = [
// //     { title: "Linked cloud accounts", value: accountLoading || accountError ? "—" : metric(accounts.length), icon: "☁", color: "#1769e0" },
// //     { title: "Running migrations", value: migrationReady ? metric(migrationStats?.running) : "—", icon: "⇄", color: "#8b5cf6" },
// //     { title: "Completed migrations", value: migrationReady ? metric(migrationStats?.completed) : "—", icon: "✓", color: "#16a34a" },
// //     { title: "Failed migrations", value: migrationReady ? metric(migrationStats?.failed) : "—", icon: "!", color: "#dc2626" },
// //   ];

// //   const recentJobs = [...jobs].sort((a, b) => {
// //     const aTime = Date.parse(a.started_at);
// //     const bTime = Date.parse(b.started_at);
// //     return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
// //   }).slice(0, 5);

// //   function openFolder(folder: DriveFile) {
// //     setCurrentFolder(folder.id);
// //     setFolderHistory(previous => [...previous, { id: folder.id, name: folder.file_name }]);
// //   }

// //   function navigateToFolder(index: number) {
// //     const newHistory = folderHistory.slice(0, index + 1);
// //     const targetFolder = newHistory[newHistory.length - 1];
// //     if (!targetFolder) return;
// //     setFolderHistory(newHistory);
// //     setCurrentFolder(targetFolder.id);
// //   }

// //   return (
// //     <div className={styles.layout}>
// //       <Sidebar />
// //       <main className={styles.main}>
// //         <header className={styles.header}>
// //           <div><h1>Dashboard</h1><p>Overview of your cloud accounts and migration activity.</p></div>
// //           <button type="button" className={styles.secondaryButton} disabled={accountLoading || statsLoading || historyLoading} onClick={refreshOverview}>↻ Refresh dashboard</button>
// //         </header>

// //         <section className={styles.welcome}>
// //           <div><h2>Welcome to SyncCloud</h2><p>Manage your cloud accounts and migrations from one place.</p></div>
// //           <Link className={styles.welcomeLink} href="/migration">New migration →</Link>
// //         </section>

// //         {statsError && <div className={styles.errorPanel} role="alert"><strong>Migration statistics unavailable</strong><p>{statsError}. Refresh the dashboard to retry.</p></div>}
// //         <section className={styles.statsGrid} aria-label="Account and migration overview">
// //           {statCards.map(stat => (
// //             <article key={stat.title} className={styles.statCard}>
// //               <span className={styles.statIcon} style={{ color: stat.color, backgroundColor: stat.color + "12" }} aria-hidden="true">{stat.icon}</span>
// //               <h3>{stat.value}</h3><p>{stat.title}</p>
// //             </article>
// //           ))}
// //         </section>
// //         {migrationReady && <div className={styles.statsNote}>
// //           <span>Total migrations: <strong>{metric(migrationStats?.total)}</strong></span>
// //           <span>Partial success: <strong>{metric(migrationStats?.partial)}</strong></span>
// //           <span>Interrupted: <strong>{metric(migrationStats?.interrupted)}</strong></span>
// //           <span className={styles.muted}>Running count is the backend's recorded status.</span>
// //         </div>}

// //         <section className={styles.quickActions}>
// //           <h2>Quick Actions</h2>
// //           <div className={styles.actionGrid}>
// //             {[
// //               { href: "/cloud-accounts", icon: "☁", title: "Connect Cloud Account", description: "Connect and manage your cloud storage." },
// //               { href: "/migration", icon: "⇄", title: "Start Migration", description: "Transfer files between cloud accounts." },
// //               { href: "/migration-history", icon: "◷", title: "Migration History", description: "Track and review previous migrations." },
// //             ].map(action => (
// //               <Link href={action.href} className={styles.actionCard} key={action.href}>
// //                 <span aria-hidden="true">{action.icon}</span>
// //                 <div><h3>{action.title}</h3><p>{action.description}</p></div>
// //                 <span className={styles.actionArrow} aria-hidden="true">→</span>
// //               </Link>
// //             ))}
// //           </div>
// //         </section>

// //         <section className={styles.recent}>
// //           <div className={styles.sectionHeader}>
// //             <div><h2>Recent migrations</h2><p className={styles.sectionDescription}>Your latest saved transfer records.</p></div>
// //             <Link href="/migration-history" className={styles.textLink}>View all →</Link>
// //           </div>
// //           {historyLoading ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading migration activity…</p></div>
// //             : historyError ? <div className={styles.emptyState} role="alert"><span className={styles.errorIcon} aria-hidden="true">!</span><h3>Migration history unavailable</h3><p>{historyError}</p><button type="button" className={styles.secondaryButton} onClick={refreshOverview}>Retry</button></div>
// //             : !recentJobs.length ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">⇄</span><h3>No migrations yet</h3><p>Your recorded transfers will appear here.</p><Link href="/migration" className={styles.primaryButton}>Start a migration</Link></div>
// //             : <div className={styles.tableWrapper} role="region" aria-label="Recent migrations" tabIndex={0}>
// //               <table className={styles.fileTable}>
// //                 <thead><tr><th scope="col">Source</th><th scope="col">Destination</th><th scope="col">Files copied</th><th scope="col">Transferred</th><th scope="col">Status</th><th scope="col">Started</th></tr></thead>
// //                 <tbody>{recentJobs.map(job => (
// //                   <tr key={job.id}>
// //                     <td><strong>{providerName(job.source_provider)}</strong><span className={styles.accountEmail}>{job.source_email}</span></td>
// //                     <td><strong>{providerName(job.destination_provider)}</strong><span className={styles.accountEmail}>{job.destination_email}</span></td>
// //                     <td>{metric(job.successful_files)} / {metric(job.total_files)}</td>
// //                     <td className={styles.fileSize}>{typeof job.total_bytes === "number" && Number.isFinite(job.total_bytes) && job.total_bytes >= 0 ? (job.total_bytes / 1048576).toFixed(2) + " MiB" : "—"}</td>
// //                     <td><span className={badgeClass(job.status)}>{statusLabel(job.status)}</span></td>
// //                     <td>{date(job.started_at)}</td>
// //                   </tr>
// //                 ))}</tbody>
// //               </table>
// //             </div>}
// //         </section>

// //         <section className={styles.recent}>
// //           <div className={styles.sectionHeader}>
// //             <div><h2>{provider} Files</h2><p className={styles.sectionDescription}>Browse your existing files and folders.</p></div>
// //             <button type="button" className={styles.secondaryButton} onClick={() => setFileRefresh(n => n + 1)} disabled={loadingFiles || !accountId || accountLoading || !!accountError}>{loadingFiles ? "Loading…" : "↻ Refresh files"}</button>
// //           </div>
// //           <div className={styles.accountToolbar}>
// //             <label htmlFor="cloud-account">Account</label>
// //             <select id="cloud-account" value={accountId} onChange={e => chooseAccount(e.target.value)} disabled={accountLoading || !!accountError || !accounts.length}>
// //               {!accounts.length && <option value="">{accountLoading ? "Loading accounts…" : "No linked accounts"}</option>}
// //               {accounts.map(a => <option key={a.id} value={a.id}>{providerName(a.provider)} — {a.account_email}</option>)}
// //             </select>
// //             <button type="button" className={styles.secondaryButton} onClick={reloadAccounts} disabled={accountLoading}>Reload accounts</button>
// //             <Link href="/cloud-accounts" className={styles.textLink}>Manage accounts →</Link>
// //           </div>
// //           <div className={styles.connectLinks}>
// //             <a className={styles.textLink} href={`${API_URL}/auth/google/login`}>Connect Google Drive</a>
// //             <a className={styles.textLink} href={`${API_URL}/auth/dropbox/login`}>Connect Dropbox</a>
// //           </div>

// //           {accountLoading ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading accounts…</p></div>
// //             : accountError ? <div className={styles.emptyState} role="alert"><h3>Unable to load accounts</h3><p>{accountError}</p><button type="button" className={styles.secondaryButton} onClick={reloadAccounts}>Retry accounts</button></div>
// //             : !accountId ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">☁</span><h3>No linked cloud accounts</h3><p>Connect a cloud account to browse files.</p><Link className={styles.primaryButton} href="/cloud-accounts">Connect an account</Link></div>
// //             : loadingFiles ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading your {provider} files…</p></div>
// //             : currentResult?.error ? <div className={styles.emptyState} role="alert"><span className={styles.errorIcon} aria-hidden="true">!</span><h3>Unable to load {provider} files</h3><p>{currentResult.error}</p><button type="button" className={styles.secondaryButton} onClick={() => setFileRefresh(n => n + 1)}>Try again</button></div>
// //             : <>
// //               <div className={styles.fileToolbar}>
// //                 <div className={styles.breadcrumbs} aria-label="Current folder">
// //                   {folderHistory.map((folder, index) => (
// //                     <span className={styles.crumb} key={`${folder.id}-${index}`}>
// //                       {index > 0 && <span aria-hidden="true">/</span>}
// //                       <button type="button" className={styles.crumbButton} aria-current={index === folderHistory.length - 1 ? "location" : undefined} onClick={() => navigateToFolder(index)}>{folder.name}</button>
// //                     </span>
// //                   ))}
// //                 </div>
// //                 <span className={styles.muted}>{visibleFiles.length} items</span>
// //               </div>
// //               {!visibleFiles.length ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">📁</span><h3>This folder is empty</h3><p>No files or folders were found here.</p></div>
// //                 : <div className={styles.tableWrapper} role="region" aria-label="Cloud files" tabIndex={0}>
// //                   <table className={styles.fileTable}>
// //                     <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Size</th><th scope="col">Action</th></tr></thead>
// //                     <tbody>{visibleFiles.map(file => (
// //                       <tr key={file.id}>
// //                         <td><div className={styles.fileName}>
// //                           <span className={styles.fileIcon} aria-hidden="true">{getFileIcon(file)}</span>
// //                           {file.is_folder ? <button type="button" className={styles.folderButton} onClick={() => openFolder(file)}>{file.file_name}</button> : <span>{file.file_name}</span>}
// //                         </div></td>
// //                         <td className={styles.fileType}>{file.is_folder ? "Folder" : file.mime_type}</td>
// //                         <td className={styles.fileSize}>{file.is_folder ? "—" : formatFileSize(file.file_size)}</td>
// //                         <td>{!file.is_folder && file.web_url && /^https?:\/\//i.test(file.web_url) ? <a className={styles.openLink} href={file.web_url} target="_blank" rel="noopener noreferrer">Open ↗</a> : "—"}</td>
// //                       </tr>
// //                     ))}</tbody>
// //                   </table>
// //                 </div>}
// //             </>}
// //         </section>
// //       </main>
// //     </div>
// //   );
// // }








// "use client";

// import { useEffect, useState } from "react";
// import Link from "next/link";
// import Sidebar from "../components/Sidebar";
// import styles from "./page.module.css";

// import { apiFetch } from "../../lib/api";
// type Account = { id: string; provider: string; account_email: string; account_name: string };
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
// type DriveResponse = { success: boolean; message?: string; total_files: number; files: DriveFile[] };
// type Stats = { total: number; completed: number; partial: number; failed: number; running: number; interrupted: number };
// type Job = {
//   id: string;
//   source_provider: string;
//   destination_provider: string;
//   source_email: string;
//   destination_email: string;
//   status: string;
//   total_files: number;
//   successful_files: number;
//   failed_files: number;
//   total_bytes: number;
//   started_at: string;
// };
// type FileResult = { accountId: string; revision: number; files: DriveFile[]; error: string };

// const providerName = (p: string) => p === "dropbox" ? "Dropbox" : p === "google_drive" ? "Google Drive" : p;
// const statusLabel = (s: string) => ({
//   completed: "Completed", partial: "Partial success", failed: "Failed",
//   running: "Running / unconfirmed", interrupted: "Interrupted",
// } as Record<string, string>)[s] || s;
// const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";
// const metric = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 ? n.toLocaleString() : "—";
// const date = (s: string) => Number.isFinite(Date.parse(s)) ? new Date(s).toLocaleString() : "Not available";

// async function get<T>(path: string, signal: AbortSignal): Promise<T> {
//   const response = await apiFetch(path, { signal });
//   const data = await response.json().catch(() => null);
//   if (!response.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `HTTP ${response.status}`);
//   if (data === null) throw new Error("Invalid API response");
//   return data;
// }

// function formatFileSize(size: number | null) {
//   if (size == null || !Number.isFinite(size) || size < 0) return "—";
//   if (size === 0) return "0 B";
//   const units = ["B", "KB", "MB", "GB", "TB"];
//   const index = Math.max(0, Math.min(units.length - 1, Math.floor(Math.log(size) / Math.log(1024))));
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

// function badgeClass(status: string) {
//   if (status === "completed") return styles.successBadge;
//   if (status === "failed") return styles.failedBadge;
//   if (status === "partial" || status === "interrupted") return styles.warningBadge;
//   return styles.neutralBadge;
// }

// export default function DashboardPage() {
//   const [accounts, setAccounts] = useState<Account[]>([]);
//   const [accountId, setAccountId] = useState("");
//   const [accountLoading, setAccountLoading] = useState(true);
//   const [accountError, setAccountError] = useState("");
//   const [accountRefresh, setAccountRefresh] = useState(0);
//   const [fileRefresh, setFileRefresh] = useState(0);
//   const [fileResult, setFileResult] = useState<FileResult | null>(null);
//   const [currentFolder, setCurrentFolder] = useState<string | null>(null);
//   const [folderHistory, setFolderHistory] = useState<{ id: string | null; name: string }[]>([{ id: null, name: "My Drive" }]);

//   const [migrationStats, setMigrationStats] = useState<Stats | null>(null);
//   const [statsLoading, setStatsLoading] = useState(true);
//   const [statsError, setStatsError] = useState("");
//   const [jobs, setJobs] = useState<Job[]>([]);
//   const [historyLoading, setHistoryLoading] = useState(true);
//   const [historyError, setHistoryError] = useState("");
//   const [overviewRefresh, setOverviewRefresh] = useState(0);

//   const account = accounts.find(a => a.id === accountId);
//   const provider = account ? providerName(account.provider) : "Cloud";

//   useEffect(() => {
//     const c = new AbortController();
//     get<{ accounts: Account[] }>("/cloud-accounts", c.signal)
//       .then(data => {
//         if (!Array.isArray(data.accounts)) throw new Error("Invalid account response");
//         if (c.signal.aborted) return;
//         const list = data.accounts.filter(a => ["google_drive", "dropbox"].includes(a.provider));
//         setAccounts(list);
//         setAccountId(previous => list.some(a => a.id === previous) ? previous : (list[0]?.id || ""));
//       })
//       .catch(e => { if (!c.signal.aborted) setAccountError(errorText(e)); })
//       .finally(() => { if (!c.signal.aborted) setAccountLoading(false); });
//     return () => c.abort();
//   }, [accountRefresh]);

//   useEffect(() => {
//     if (!accountId) return;
//     const c = new AbortController();
//     get<DriveResponse>(`/cloud-accounts/${encodeURIComponent(accountId)}/files`, c.signal)
//       .then(data => {
//         if (!data.success) throw new Error(data.message || "File listing failed");
//         if (!Array.isArray(data.files)) throw new Error("Invalid file response");
//         if (c.signal.aborted) return;
//         setFileResult({ accountId, revision: fileRefresh, files: data.files, error: "" });
//         setCurrentFolder(null);
//         setFolderHistory([{ id: null, name: provider }]);
//       })
//       .catch(e => {
//         if (!c.signal.aborted) setFileResult({ accountId, revision: fileRefresh, files: [], error: errorText(e) });
//       });
//     return () => c.abort();
//   }, [accountId, provider, fileRefresh]);

//   useEffect(() => {
//     const c = new AbortController();
//     get<Stats>("/migration-history/stats", c.signal)
//       .then(data => {
//         const keys: (keyof Stats)[] = ["total", "completed", "partial", "failed", "running", "interrupted"];
//         if (!keys.every(k => typeof data[k] === "number" && Number.isFinite(data[k]) && data[k] >= 0)) throw new Error("Invalid migration statistics");
//         if (!c.signal.aborted) setMigrationStats(data);
//       })
//       .catch(e => { if (!c.signal.aborted) setStatsError(errorText(e)); })
//       .finally(() => { if (!c.signal.aborted) setStatsLoading(false); });
//     get<{ migrations: Job[] }>("/migration-history", c.signal)
//       .then(data => {
//         if (!Array.isArray(data.migrations)) throw new Error("Invalid history response");
//         if (!c.signal.aborted) setJobs(data.migrations);
//       })
//       .catch(e => { if (!c.signal.aborted) setHistoryError(errorText(e)); })
//       .finally(() => { if (!c.signal.aborted) setHistoryLoading(false); });
//     return () => c.abort();
//   }, [overviewRefresh]);

//   function reloadAccounts() {
//     setAccountLoading(true);
//     setAccountError("");
//     setAccountRefresh(n => n + 1);
//     setFileRefresh(n => n + 1);
//   }

//   function refreshOverview() {
//     reloadAccounts();
//     setStatsLoading(true);
//     setHistoryLoading(true);
//     setStatsError("");
//     setHistoryError("");
//     setOverviewRefresh(n => n + 1);
//   }

//   function chooseAccount(id: string) {
//     setAccountId(id);
//     setFileResult(null);
//     setCurrentFolder(null);
//     setFolderHistory([{ id: null, name: "Cloud" }]);
//   }

//   const currentResult = fileResult && fileResult.accountId === accountId && fileResult.revision === fileRefresh ? fileResult : null;
//   const loadingFiles = Boolean(accountId) && !currentResult;
//   const files = currentResult?.files ?? [];
//   const visibleFiles = files.filter(file => file.parent_file_id === currentFolder);
//   const migrationReady = !statsLoading && !statsError && migrationStats !== null;
//   const statCards = [
//     { title: "Linked cloud accounts", value: accountLoading || accountError ? "—" : metric(accounts.length), icon: "☁", color: "#1769e0" },
//     { title: "Running migrations", value: migrationReady ? metric(migrationStats?.running) : "—", icon: "⇄", color: "#8b5cf6" },
//     { title: "Completed migrations", value: migrationReady ? metric(migrationStats?.completed) : "—", icon: "✓", color: "#16a34a" },
//     { title: "Failed migrations", value: migrationReady ? metric(migrationStats?.failed) : "—", icon: "!", color: "#dc2626" },
//   ];

//   const recentJobs = [...jobs].sort((a, b) => {
//     const aTime = Date.parse(a.started_at);
//     const bTime = Date.parse(b.started_at);
//     return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
//   }).slice(0, 5);

//   function openFolder(folder: DriveFile) {
//     setCurrentFolder(folder.id);
//     setFolderHistory(previous => [...previous, { id: folder.id, name: folder.file_name }]);
//   }

//   function navigateToFolder(index: number) {
//     const newHistory = folderHistory.slice(0, index + 1);
//     const targetFolder = newHistory[newHistory.length - 1];
//     if (!targetFolder) return;
//     setFolderHistory(newHistory);
//     setCurrentFolder(targetFolder.id);
//   }

//   return (
//     <div className={styles.layout}>
//       <Sidebar />
//       <main className={styles.main}>
//         <header className={styles.header}>
//           <div><h1>Dashboard</h1><p>Overview of your cloud accounts and migration activity.</p></div>
//           <button type="button" className={styles.secondaryButton} disabled={accountLoading || statsLoading || historyLoading} onClick={refreshOverview}>↻ Refresh dashboard</button>
//         </header>

//         <section className={styles.welcome}>
//           <div><h2>Welcome to SyncCloud</h2><p>Manage your cloud accounts and migrations from one place.</p></div>
//           <Link className={styles.welcomeLink} href="/migration">New migration →</Link>
//         </section>

//         {statsError && <div className={styles.errorPanel} role="alert"><strong>Migration statistics unavailable</strong><p>{statsError}. Refresh the dashboard to retry.</p></div>}
//         <section className={styles.statsGrid} aria-label="Account and migration overview">
//           {statCards.map(stat => (
//             <article key={stat.title} className={styles.statCard}>
//               <span className={styles.statIcon} style={{ color: stat.color, backgroundColor: stat.color + "12" }} aria-hidden="true">{stat.icon}</span>
//               <h3>{stat.value}</h3><p>{stat.title}</p>
//             </article>
//           ))}
//         </section>
//         {migrationReady && <div className={styles.statsNote}>
//           <span>Total migrations: <strong>{metric(migrationStats?.total)}</strong></span>
//           <span>Partial success: <strong>{metric(migrationStats?.partial)}</strong></span>
//           <span>Interrupted: <strong>{metric(migrationStats?.interrupted)}</strong></span>
//           <span className={styles.muted}>Running count is the backend's recorded status.</span>
//         </div>}

//         <section className={styles.quickActions}>
//           <h2>Quick Actions</h2>
//           <div className={styles.actionGrid}>
//             {[
//               { href: "/cloud-accounts", icon: "☁", title: "Connect Cloud Account", description: "Connect and manage your cloud storage." },
//               { href: "/migration", icon: "⇄", title: "Start Migration", description: "Transfer files between cloud accounts." },
//               { href: "/migration-history", icon: "◷", title: "Migration History", description: "Track and review previous migrations." },
//             ].map(action => (
//               <Link href={action.href} className={styles.actionCard} key={action.href}>
//                 <span aria-hidden="true">{action.icon}</span>
//                 <div><h3>{action.title}</h3><p>{action.description}</p></div>
//                 <span className={styles.actionArrow} aria-hidden="true">→</span>
//               </Link>
//             ))}
//           </div>
//         </section>

//         <section className={styles.recent}>
//           <div className={styles.sectionHeader}>
//             <div><h2>Recent migrations</h2><p className={styles.sectionDescription}>Your latest saved transfer records.</p></div>
//             <Link href="/migration-history" className={styles.textLink}>View all →</Link>
//           </div>
//           {historyLoading ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading migration activity…</p></div>
//             : historyError ? <div className={styles.emptyState} role="alert"><span className={styles.errorIcon} aria-hidden="true">!</span><h3>Migration history unavailable</h3><p>{historyError}</p><button type="button" className={styles.secondaryButton} onClick={refreshOverview}>Retry</button></div>
//             : !recentJobs.length ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">⇄</span><h3>No migrations yet</h3><p>Your recorded transfers will appear here.</p><Link href="/migration" className={styles.primaryButton}>Start a migration</Link></div>
//             : <div className={styles.tableWrapper} role="region" aria-label="Recent migrations" tabIndex={0}>
//               <table className={styles.fileTable}>
//                 <thead><tr><th scope="col">Source</th><th scope="col">Destination</th><th scope="col">Files copied</th><th scope="col">Transferred</th><th scope="col">Status</th><th scope="col">Started</th></tr></thead>
//                 <tbody>{recentJobs.map(job => (
//                   <tr key={job.id}>
//                     <td><strong>{providerName(job.source_provider)}</strong><span className={styles.accountEmail}>{job.source_email}</span></td>
//                     <td><strong>{providerName(job.destination_provider)}</strong><span className={styles.accountEmail}>{job.destination_email}</span></td>
//                     <td>{metric(job.successful_files)} / {metric(job.total_files)}</td>
//                     <td className={styles.fileSize}>{typeof job.total_bytes === "number" && Number.isFinite(job.total_bytes) && job.total_bytes >= 0 ? (job.total_bytes / 1048576).toFixed(2) + " MiB" : "—"}</td>
//                     <td><span className={badgeClass(job.status)}>{statusLabel(job.status)}</span></td>
//                     <td>{date(job.started_at)}</td>
//                   </tr>
//                 ))}</tbody>
//               </table>
//             </div>}
//         </section>

//         <section className={styles.recent}>
//           <div className={styles.sectionHeader}>
//             <div><h2>{provider} Files</h2><p className={styles.sectionDescription}>Browse your existing files and folders.</p></div>
//             <button type="button" className={styles.secondaryButton} onClick={() => setFileRefresh(n => n + 1)} disabled={loadingFiles || !accountId || accountLoading || !!accountError}>{loadingFiles ? "Loading…" : "↻ Refresh files"}</button>
//           </div>
//           <div className={styles.accountToolbar}>
//             <label htmlFor="cloud-account">Account</label>
//             <select id="cloud-account" value={accountId} onChange={e => chooseAccount(e.target.value)} disabled={accountLoading || !!accountError || !accounts.length}>
//               {!accounts.length && <option value="">{accountLoading ? "Loading accounts…" : "No linked accounts"}</option>}
//               {accounts.map(a => <option key={a.id} value={a.id}>{providerName(a.provider)} — {a.account_email}</option>)}
//             </select>
//             <button type="button" className={styles.secondaryButton} onClick={reloadAccounts} disabled={accountLoading}>Reload accounts</button>
//             <Link href="/cloud-accounts" className={styles.textLink}>Manage accounts →</Link>
//           </div>
//           <div className={styles.connectLinks}>
//             <Link className={styles.textLink} href="/cloud-accounts">Connect Google Drive</Link>
//             <Link className={styles.textLink} href="/cloud-accounts">Connect Dropbox</Link>
//           </div>

//           {accountLoading ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading accounts…</p></div>
//             : accountError ? <div className={styles.emptyState} role="alert"><h3>Unable to load accounts</h3><p>{accountError}</p><button type="button" className={styles.secondaryButton} onClick={reloadAccounts}>Retry accounts</button></div>
//             : !accountId ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">☁</span><h3>No linked cloud accounts</h3><p>Connect a cloud account to browse files.</p><Link className={styles.primaryButton} href="/cloud-accounts">Connect an account</Link></div>
//             : loadingFiles ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading your {provider} files…</p></div>
//             : currentResult?.error ? <div className={styles.emptyState} role="alert"><span className={styles.errorIcon} aria-hidden="true">!</span><h3>Unable to load {provider} files</h3><p>{currentResult.error}</p><button type="button" className={styles.secondaryButton} onClick={() => setFileRefresh(n => n + 1)}>Try again</button></div>
//             : <>
//               <div className={styles.fileToolbar}>
//                 <div className={styles.breadcrumbs} aria-label="Current folder">
//                   {folderHistory.map((folder, index) => (
//                     <span className={styles.crumb} key={`${folder.id}-${index}`}>
//                       {index > 0 && <span aria-hidden="true">/</span>}
//                       <button type="button" className={styles.crumbButton} aria-current={index === folderHistory.length - 1 ? "location" : undefined} onClick={() => navigateToFolder(index)}>{folder.name}</button>
//                     </span>
//                   ))}
//                 </div>
//                 <span className={styles.muted}>{visibleFiles.length} items</span>
//               </div>
//               {!visibleFiles.length ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">📁</span><h3>This folder is empty</h3><p>No files or folders were found here.</p></div>
//                 : <div className={styles.tableWrapper} role="region" aria-label="Cloud files" tabIndex={0}>
//                   <table className={styles.fileTable}>
//                     <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Size</th><th scope="col">Action</th></tr></thead>
//                     <tbody>{visibleFiles.map(file => (
//                       <tr key={file.id}>
//                         <td><div className={styles.fileName}>
//                           <span className={styles.fileIcon} aria-hidden="true">{getFileIcon(file)}</span>
//                           {file.is_folder ? <button type="button" className={styles.folderButton} onClick={() => openFolder(file)}>{file.file_name}</button> : <span>{file.file_name}</span>}
//                         </div></td>
//                         <td className={styles.fileType}>{file.is_folder ? "Folder" : file.mime_type}</td>
//                         <td className={styles.fileSize}>{file.is_folder ? "—" : formatFileSize(file.file_size)}</td>
//                         <td>{!file.is_folder && file.web_url && /^https?:\/\//i.test(file.web_url) ? <a className={styles.openLink} href={file.web_url} target="_blank" rel="noopener noreferrer">Open ↗</a> : "—"}</td>
//                       </tr>
//                     ))}</tbody>
//                   </table>
//                 </div>}
//             </>}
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

import { authenticatedFetch } from "../../lib/api";
type Account = { id: string; provider: string; account_email: string; account_name: string };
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
type DriveResponse = { success: boolean; message?: string; total_files: number; files: DriveFile[] };
type Stats = { total: number; completed: number; partial: number; failed: number; running: number; interrupted: number };
type Job = {
  id: string;
  source_provider: string;
  destination_provider: string;
  source_email: string;
  destination_email: string;
  status: string;
  total_files: number;
  successful_files: number;
  failed_files: number;
  total_bytes: number;
  started_at: string;
};
type FileResult = { accountId: string; revision: number; files: DriveFile[]; error: string };

const providerName = (p: string) => p === "dropbox" ? "Dropbox" : p === "google_drive" ? "Google Drive" : p;
const statusLabel = (s: string) => ({
  completed: "Completed", partial: "Partial success", failed: "Failed",
  running: "Running / unconfirmed", interrupted: "Interrupted",
} as Record<string, string>)[s] || s;
const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";
const metric = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 ? n.toLocaleString() : "—";
const date = (s: string) => Number.isFinite(Date.parse(s)) ? new Date(s).toLocaleString() : "Not available";

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await authenticatedFetch(path, { signal });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `HTTP ${response.status}`);
  if (data === null) throw new Error("Invalid API response");
  return data;
}

function formatFileSize(size: number | null) {
  if (size == null || !Number.isFinite(size) || size < 0) return "—";
  if (size === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.max(0, Math.min(units.length - 1, Math.floor(Math.log(size) / Math.log(1024))));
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

function badgeClass(status: string) {
  if (status === "completed") return styles.successBadge;
  if (status === "failed") return styles.failedBadge;
  if (status === "partial" || status === "interrupted") return styles.warningBadge;
  return styles.neutralBadge;
}

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState("");
  const [accountRefresh, setAccountRefresh] = useState(0);
  const [fileRefresh, setFileRefresh] = useState(0);
  const [fileResult, setFileResult] = useState<FileResult | null>(null);
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [folderHistory, setFolderHistory] = useState<{ id: string | null; name: string }[]>([{ id: null, name: "My Drive" }]);

  const [migrationStats, setMigrationStats] = useState<Stats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [overviewRefresh, setOverviewRefresh] = useState(0);

  const account = accounts.find(a => a.id === accountId);
  const provider = account ? providerName(account.provider) : "Cloud";

  useEffect(() => {
    const c = new AbortController();
    get<{ accounts: Account[] }>("/cloud-accounts", c.signal)
      .then(data => {
        if (!Array.isArray(data.accounts)) throw new Error("Invalid account response");
        if (c.signal.aborted) return;
        const list = data.accounts.filter(a => ["google_drive", "dropbox"].includes(a.provider));
        setAccounts(list);
        setAccountId(previous => list.some(a => a.id === previous) ? previous : (list[0]?.id || ""));
      })
      .catch(e => { if (!c.signal.aborted) setAccountError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setAccountLoading(false); });
    return () => c.abort();
  }, [accountRefresh]);

  useEffect(() => {
    if (!accountId) return;
    const c = new AbortController();
    get<DriveResponse>(`/cloud-accounts/${encodeURIComponent(accountId)}/files`, c.signal)
      .then(data => {
        if (!data.success) throw new Error(data.message || "File listing failed");
        if (!Array.isArray(data.files)) throw new Error("Invalid file response");
        if (c.signal.aborted) return;
        setFileResult({ accountId, revision: fileRefresh, files: data.files, error: "" });
        setCurrentFolder(null);
        setFolderHistory([{ id: null, name: provider }]);
      })
      .catch(e => {
        if (!c.signal.aborted) setFileResult({ accountId, revision: fileRefresh, files: [], error: errorText(e) });
      });
    return () => c.abort();
  }, [accountId, provider, fileRefresh]);

  useEffect(() => {
    const c = new AbortController();
    get<Stats>("/migration-history/stats", c.signal)
      .then(data => {
        const keys: (keyof Stats)[] = ["total", "completed", "partial", "failed", "running", "interrupted"];
        if (!keys.every(k => typeof data[k] === "number" && Number.isFinite(data[k]) && data[k] >= 0)) throw new Error("Invalid migration statistics");
        if (!c.signal.aborted) setMigrationStats(data);
      })
      .catch(e => { if (!c.signal.aborted) setStatsError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setStatsLoading(false); });
    get<{ migrations: Job[] }>("/migration-history", c.signal)
      .then(data => {
        if (!Array.isArray(data.migrations)) throw new Error("Invalid history response");
        if (!c.signal.aborted) setJobs(data.migrations);
      })
      .catch(e => { if (!c.signal.aborted) setHistoryError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setHistoryLoading(false); });
    return () => c.abort();
  }, [overviewRefresh]);

  function reloadAccounts() {
    setAccountLoading(true);
    setAccountError("");
    setAccountRefresh(n => n + 1);
    setFileRefresh(n => n + 1);
  }

  function refreshOverview() {
    reloadAccounts();
    setStatsLoading(true);
    setHistoryLoading(true);
    setStatsError("");
    setHistoryError("");
    setOverviewRefresh(n => n + 1);
  }

  function chooseAccount(id: string) {
    setAccountId(id);
    setFileResult(null);
    setCurrentFolder(null);
    setFolderHistory([{ id: null, name: "Cloud" }]);
  }

  const currentResult = fileResult && fileResult.accountId === accountId && fileResult.revision === fileRefresh ? fileResult : null;
  const loadingFiles = Boolean(accountId) && !currentResult;
  const files = currentResult?.files ?? [];
  const visibleFiles = files.filter(file => file.parent_file_id === currentFolder);
  const migrationReady = !statsLoading && !statsError && migrationStats !== null;
  const statCards = [
    { title: "Linked cloud accounts", value: accountLoading || accountError ? "—" : metric(accounts.length), icon: "☁", color: "#1769e0" },
    { title: "Running migrations", value: migrationReady ? metric(migrationStats?.running) : "—", icon: "⇄", color: "#8b5cf6" },
    { title: "Completed migrations", value: migrationReady ? metric(migrationStats?.completed) : "—", icon: "✓", color: "#16a34a" },
    { title: "Failed migrations", value: migrationReady ? metric(migrationStats?.failed) : "—", icon: "!", color: "#dc2626" },
  ];

  const recentJobs = [...jobs].sort((a, b) => {
    const aTime = Date.parse(a.started_at);
    const bTime = Date.parse(b.started_at);
    return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
  }).slice(0, 5);

  function openFolder(folder: DriveFile) {
    setCurrentFolder(folder.id);
    setFolderHistory(previous => [...previous, { id: folder.id, name: folder.file_name }]);
  }

  function navigateToFolder(index: number) {
    const newHistory = folderHistory.slice(0, index + 1);
    const targetFolder = newHistory[newHistory.length - 1];
    if (!targetFolder) return;
    setFolderHistory(newHistory);
    setCurrentFolder(targetFolder.id);
  }

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main}>
        <header className={styles.header}>
          <div><h1>Dashboard</h1><p>Overview of your cloud accounts and migration activity.</p></div>
          <button type="button" className={styles.secondaryButton} disabled={accountLoading || statsLoading || historyLoading} onClick={refreshOverview}>↻ Refresh dashboard</button>
        </header>

        <section className={styles.welcome}>
          <div><h2>Welcome to SyncCloud</h2><p>Manage your cloud accounts and migrations from one place.</p></div>
          <Link className={styles.welcomeLink} href="/migration">New migration →</Link>
        </section>

        {statsError && <div className={styles.errorPanel} role="alert"><strong>Migration statistics unavailable</strong><p>{statsError}. Refresh the dashboard to retry.</p></div>}
        <section className={styles.statsGrid} aria-label="Account and migration overview">
          {statCards.map(stat => (
            <article key={stat.title} className={styles.statCard}>
              <span className={styles.statIcon} style={{ color: stat.color, backgroundColor: stat.color + "12" }} aria-hidden="true">{stat.icon}</span>
              <h3>{stat.value}</h3><p>{stat.title}</p>
            </article>
          ))}
        </section>
        {migrationReady && <div className={styles.statsNote}>
          <span>Total migrations: <strong>{metric(migrationStats?.total)}</strong></span>
          <span>Partial success: <strong>{metric(migrationStats?.partial)}</strong></span>
          <span>Interrupted: <strong>{metric(migrationStats?.interrupted)}</strong></span>
          <span className={styles.muted}>Running count is the backend&apos;s recorded status.</span>
        </div>}

        <section className={styles.quickActions}>
          <h2>Quick Actions</h2>
          <div className={styles.actionGrid}>
            {[
              { href: "/cloud-accounts", icon: "☁", title: "Connect Cloud Account", description: "Connect and manage your cloud storage." },
              { href: "/migration", icon: "⇄", title: "Start Migration", description: "Transfer files between cloud accounts." },
              { href: "/migration-history", icon: "◷", title: "Migration History", description: "Track and review previous migrations." },
            ].map(action => (
              <Link href={action.href} className={styles.actionCard} key={action.href}>
                <span aria-hidden="true">{action.icon}</span>
                <div><h3>{action.title}</h3><p>{action.description}</p></div>
                <span className={styles.actionArrow} aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </section>

        <section className={styles.recent}>
          <div className={styles.sectionHeader}>
            <div><h2>Recent migrations</h2><p className={styles.sectionDescription}>Your latest saved transfer records.</p></div>
            <Link href="/migration-history" className={styles.textLink}>View all →</Link>
          </div>
          {historyLoading ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading migration activity…</p></div>
            : historyError ? <div className={styles.emptyState} role="alert"><span className={styles.errorIcon} aria-hidden="true">!</span><h3>Migration history unavailable</h3><p>{historyError}</p><button type="button" className={styles.secondaryButton} onClick={refreshOverview}>Retry</button></div>
            : !recentJobs.length ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">⇄</span><h3>No migrations yet</h3><p>Your recorded transfers will appear here.</p><Link href="/migration" className={styles.primaryButton}>Start a migration</Link></div>
            : <div className={styles.tableWrapper} role="region" aria-label="Recent migrations" tabIndex={0}>
              <table className={styles.fileTable}>
                <thead><tr><th scope="col">Source</th><th scope="col">Destination</th><th scope="col">Files copied</th><th scope="col">Transferred</th><th scope="col">Status</th><th scope="col">Started</th></tr></thead>
                <tbody>{recentJobs.map(job => (
                  <tr key={job.id}>
                    <td><strong>{providerName(job.source_provider)}</strong><span className={styles.accountEmail}>{job.source_email}</span></td>
                    <td><strong>{providerName(job.destination_provider)}</strong><span className={styles.accountEmail}>{job.destination_email}</span></td>
                    <td>{metric(job.successful_files)} / {metric(job.total_files)}</td>
                    <td className={styles.fileSize}>{typeof job.total_bytes === "number" && Number.isFinite(job.total_bytes) && job.total_bytes >= 0 ? (job.total_bytes / 1048576).toFixed(2) + " MiB" : "—"}</td>
                    <td><span className={badgeClass(job.status)}>{statusLabel(job.status)}</span></td>
                    <td>{date(job.started_at)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>}
        </section>

        <section className={styles.recent}>
          <div className={styles.sectionHeader}>
            <div><h2>{provider} Files</h2><p className={styles.sectionDescription}>Browse your existing files and folders.</p></div>
            <button type="button" className={styles.secondaryButton} onClick={() => setFileRefresh(n => n + 1)} disabled={loadingFiles || !accountId || accountLoading || !!accountError}>{loadingFiles ? "Loading…" : "↻ Refresh files"}</button>
          </div>
          <div className={styles.accountToolbar}>
            <label htmlFor="cloud-account">Account</label>
            <select id="cloud-account" value={accountId} onChange={e => chooseAccount(e.target.value)} disabled={accountLoading || !!accountError || !accounts.length}>
              {!accounts.length && <option value="">{accountLoading ? "Loading accounts…" : "No linked accounts"}</option>}
              {accounts.map(a => <option key={a.id} value={a.id}>{providerName(a.provider)} — {a.account_email}</option>)}
            </select>
            <button type="button" className={styles.secondaryButton} onClick={reloadAccounts} disabled={accountLoading}>Reload accounts</button>
            <Link href="/cloud-accounts" className={styles.textLink}>Manage accounts →</Link>
          </div>
          <div className={styles.connectLinks}>
            <Link className={styles.textLink} href="/cloud-accounts">Connect Google Drive</Link>
            <Link className={styles.textLink} href="/cloud-accounts">Connect Dropbox</Link>
          </div>

          {accountLoading ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading accounts…</p></div>
            : accountError ? <div className={styles.emptyState} role="alert"><h3>Unable to load accounts</h3><p>{accountError}</p><button type="button" className={styles.secondaryButton} onClick={reloadAccounts}>Retry accounts</button></div>
            : !accountId ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">☁</span><h3>No linked cloud accounts</h3><p>Connect a cloud account to browse files.</p><Link className={styles.primaryButton} href="/cloud-accounts">Connect an account</Link></div>
            : loadingFiles ? <div className={styles.emptyState} role="status"><span className={styles.spinner} aria-hidden="true" /><p>Loading your {provider} files…</p></div>
            : currentResult?.error ? <div className={styles.emptyState} role="alert"><span className={styles.errorIcon} aria-hidden="true">!</span><h3>Unable to load {provider} files</h3><p>{currentResult.error}</p><button type="button" className={styles.secondaryButton} onClick={() => setFileRefresh(n => n + 1)}>Try again</button></div>
            : <>
              <div className={styles.fileToolbar}>
                <div className={styles.breadcrumbs} aria-label="Current folder">
                  {folderHistory.map((folder, index) => (
                    <span className={styles.crumb} key={`${folder.id}-${index}`}>
                      {index > 0 && <span aria-hidden="true">/</span>}
                      <button type="button" className={styles.crumbButton} aria-current={index === folderHistory.length - 1 ? "location" : undefined} onClick={() => navigateToFolder(index)}>{folder.name}</button>
                    </span>
                  ))}
                </div>
                <span className={styles.muted}>{visibleFiles.length} items</span>
              </div>
              {!visibleFiles.length ? <div className={styles.emptyState}><span className={styles.emptyIcon} aria-hidden="true">📁</span><h3>This folder is empty</h3><p>No files or folders were found here.</p></div>
                : <div className={styles.tableWrapper} role="region" aria-label="Cloud files" tabIndex={0}>
                  <table className={styles.fileTable}>
                    <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Size</th><th scope="col">Action</th></tr></thead>
                    <tbody>{visibleFiles.map(file => (
                      <tr key={file.id}>
                        <td><div className={styles.fileName}>
                          <span className={styles.fileIcon} aria-hidden="true">{getFileIcon(file)}</span>
                          {file.is_folder ? <button type="button" className={styles.folderButton} onClick={() => openFolder(file)}>{file.file_name}</button> : <span>{file.file_name}</span>}
                        </div></td>
                        <td className={styles.fileType}>{file.is_folder ? "Folder" : file.mime_type}</td>
                        <td className={styles.fileSize}>{file.is_folder ? "—" : formatFileSize(file.file_size)}</td>
                        <td>{!file.is_folder && file.web_url && /^https?:\/\//i.test(file.web_url) ? <a className={styles.openLink} href={file.web_url} target="_blank" rel="noopener noreferrer">Open ↗</a> : "—"}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>}
            </>}
        </section>
      </main>
    </div>
  );
}
