// "use client";

// import { useEffect, useState, useRef, useMemo } from "react";
// import Link from "next/link";
// import Sidebar from "../components/Sidebar";
// import CloudProviderLabel from "../components/CloudProviderLabel";
// import styles from "./page.module.css";
// import transferStyles from "./transfer-method.module.css";
// import conflictStyles from "./duplicate-check.module.css";
// import explorerStyles from "./folder-explorer.module.css";
// import progressStyles from "./transfer-progress.module.css";
// import FilePreviewDialog, { type FilePreviewTarget } from "../components/FilePreviewDialog";
// import previewStyles from "../components/file-preview.module.css";
// import { buildFileTree, type FileItem } from "./folder-explorer";
// import { authenticatedFetch } from "../../lib/api";

// const API_URL = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
// const MAX_FILE_SIZE = 20 * 1024 * 1024;

// type Account = { id: string; provider: string; account_email: string };
// type DestinationItem = FileItem & { path?: string; file_path?: string };
// type NameConflict = { source: FileItem; matches: (DestinationItem & { locationLabel: string })[] };
// type Result = { file_id: string; status: string; file_name?: string; error?: string; web_url?: string; destination_file_id?: string };
// type ApiResponse = { detail?: unknown; message?: string; success?: boolean; accounts?: Account[]; files?: FileItem[]; results?: Result[] };

// const name = (p: string) => p === "google_drive" ? "Google Drive" : p === "dropbox" ? "Dropbox" : p === "box" ? "Box" : p;
// const supported = (p: string) => ["google_drive", "dropbox", "box"].includes(p);
// function routeProvider(p: string): string {
//   switch (p) {
//     case "google_drive": return "google";
//     case "dropbox": return "dropbox";
//     case "box": return "box";
//     default: throw new Error(`Unsupported cloud provider: ${p}`);
//   }
// }
// const eligible = (f: FileItem) => !f.is_folder && (f.file_size ?? 0) <= MAX_FILE_SIZE;
// const size = (n: number | null) => n == null ? "Unknown size" : n >= 1024 ** 2 ? (n / 1024 ** 2).toFixed(2) + " MiB" : n >= 1024 ? (n / 1024).toFixed(1) + " KiB" : n + " B";
// const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";

// function formatDuration(milliseconds: number): string {
//   const seconds = Math.max(0, Math.floor(milliseconds / 1000));
//   const hours = Math.floor(seconds / 3600);
//   const minutes = Math.floor((seconds % 3600) / 60);
//   const remainder = seconds % 60;
//   return hours > 0
//     ? `${hours}h ${String(minutes).padStart(2, "0")}m ${String(remainder).padStart(2, "0")}s`
//     : `${String(minutes).padStart(2, "0")}m ${String(remainder).padStart(2, "0")}s`;
// }

// async function read(r: Response): Promise<ApiResponse> {
//   const data: ApiResponse | null = await r.json().catch(() => null);
//   if (!r.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `HTTP ${r.status}`);
//   if (!data) throw new Error("Invalid response from the server");
//   return data;
// }

// export default function MigrationPage() {
//   const [accounts, setAccounts] = useState<Account[]>([]);
//   const [accountLoading, setAccountLoading] = useState(true);
//   const [accountError, setAccountError] = useState("");
//   const [accountRefresh, setAccountRefresh] = useState(0);
//   const [source, setSource] = useState("");
//   const [previewTarget, setPreviewTarget] = useState<FilePreviewTarget | null>(null);
//   const [destination, setDestination] = useState("");
//   const [files, setFiles] = useState<FileItem[]>([]);
//   const [selected, setSelected] = useState<string[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [fileError, setFileError] = useState("");
//   const [fileRefresh, setFileRefresh] = useState(0);
//   const [busy, setBusy] = useState(false);
//   const running = useRef(false);
//   const transferStartRef = useRef<number | null>(null);
//   const [elapsedMs, setElapsedMs] = useState(0);
//   const [submittedIds, setSubmittedIds] = useState<string[]>([]);

//   useEffect(() => {
//     if (!busy) return;
//     const tick = () => {
//       const started = transferStartRef.current;
//       if (started !== null) setElapsedMs(performance.now() - started);
//     };
//     tick();
//     const interval = window.setInterval(tick, 500);
//     return () => window.clearInterval(interval);
//   }, [busy]);
//   const [error, setError] = useState("");
//   const [results, setResults] = useState<Result[]>([]);
//   const [review, setReview] = useState(false);
//   const [query, setQuery] = useState("");
//   const [currentFolder, setCurrentFolder] = useState<string | null>(null);
//   const columnBrowserRef = useRef<HTMLDivElement>(null);
//   const [checking, setChecking] = useState(false);
//   const [checkError, setCheckError] = useState("");
//   const [conflicts, setConflicts] = useState<NameConflict[] | null>(null);
//   const conflictDialog = useRef<HTMLDialogElement>(null);
//   const checkingRef = useRef(false);

//   useEffect(() => {
//     const dialog = conflictDialog.current;
//     if (conflicts && dialog && !dialog.open) dialog.showModal();
//   }, [conflicts]);

//   const src = accounts.find(a => a.id === source);
//   const dst = accounts.find(a => a.id === destination);

//   useEffect(() => {
//     const c = new AbortController();
//     authenticatedFetch("/cloud-accounts", { signal: c.signal, cache: "no-store" })
//       .then(read)
//       .then(data => {
//         if (!Array.isArray(data.accounts)) throw new Error("Invalid account response");
//         if (!c.signal.aborted) setAccounts(data.accounts.filter(a => supported(a.provider)));
//       })
//       .catch(e => { if (!c.signal.aborted) setAccountError(errorText(e)); })
//       .finally(() => { if (!c.signal.aborted) setAccountLoading(false); });
//     return () => c.abort();
//   }, [accountRefresh]);

//   useEffect(() => {
//     if (!source) return;
//     const c = new AbortController();
//     authenticatedFetch(`/cloud-accounts/${encodeURIComponent(source)}/files`, { signal: c.signal, cache: "no-store" })
//       .then(read)
//       .then(data => {
//         if (!data.success) throw new Error(data.message || "File listing failed");
//         if (!Array.isArray(data.files)) throw new Error("Invalid file response");
//         if (!c.signal.aborted) setFiles(data.files);
//       })
//       .catch(e => { if (!c.signal.aborted) setFileError(errorText(e)); })
//       .finally(() => { if (!c.signal.aborted) setLoading(false); });
//     return () => c.abort();
//   }, [source, fileRefresh]);

//   const selectableFiles = files.filter(eligible);
//   const allSelected = selectableFiles.length > 0 && selectableFiles.every(f => selected.includes(f.id));
//   const selectedFiles = selectableFiles.filter(f => selected.includes(f.id));
//   const knownBytes = selectedFiles.reduce((sum, f) => sum + (f.file_size ?? 0), 0);
//   const unknownSizes = selectedFiles.filter(f => f.file_size == null).length;
//   const tree = useMemo(() => buildFileTree(files), [files]);
//   const selectedSet = new Set(selected);
//   const currentFolderItem = currentFolder === null ? undefined : tree.byId.get(currentFolder);
//   const folderTrail = currentFolderItem ? [...(tree.ancestors(currentFolderItem) ?? []), currentFolderItem] : [];
//   const searching = query.trim().length > 0;
//   const unknownLocations = files.filter(file => tree.ancestors(file) === null).length;
//   const oversizedCount = files.filter(file => !file.is_folder && !eligible(file)).length;
//   const sortItems = (items: FileItem[]) => [...items].sort((a, b) => Number(b.is_folder) - Number(a.is_folder) || a.file_name.localeCompare(b.file_name));
//   const rootFiles = sortItems(files.filter(file => file.parent_file_id === null || tree.ancestors(file) === null));
//   const searchFiles = searching
//     ? sortItems(files.filter(file => (tree.path(file) ?? file.file_name).toLowerCase().includes(query.trim().toLowerCase())))
//     : [];
//   const columns = searching
//     ? [{ id: "search", title: "Search results", items: searchFiles, expanded: null }]
//     : [
//       { id: "root", title: src ? `${name(src.provider)} root` : "Cloud root", items: rootFiles, expanded: folderTrail[0]?.id ?? null },
//       ...folderTrail.map((folder, index) => ({
//         id: folder.id,
//         title: folder.file_name,
//         items: sortItems(tree.children.get(folder.id) ?? []),
//         expanded: folderTrail[index + 1]?.id ?? null,
//       })),
//     ];

//   useEffect(() => {
//     const browser = columnBrowserRef.current;
//     if (browser) browser.scrollLeft = currentFolder === null || searching ? 0 : browser.scrollWidth;
//   }, [currentFolder, searching]);


//   function navigateFolder(id: string | null) {
//     setCurrentFolder(id);
//     setQuery("");
//   }

//   function toggleFolder(folderId: string, checked: boolean) {
//     const ids = tree.descendants(folderId).filter(eligible).map(file => file.id);
//     const next = new Set(selected);
//     for (const id of ids) {
//       if (checked) next.add(id);
//       else next.delete(id);
//     }
//     updateSelection([...next]);
//   }
//   const ready = !!src && !!dst && src.id !== dst.id && selected.length > 0 &&
//     selectedFiles.length === selected.length && !loading && !accountLoading && !accountError && !fileError && !busy && results.length === 0;
//   const completed = results.length > 0;
//   const locked = busy || checking || review || completed || Boolean(error);
//   const currentStep = busy || completed || error ? 2 : review ? 1 : 0;
//   const successCount = results.filter(r => r.status === "success").length;
//   const submittedSet = new Set(submittedIds);
//   const matchedResultIds = new Set(results.filter(result => submittedSet.has(result.file_id)).map(result => result.file_id));
//   const unconfirmedCount = Math.max(0, submittedSet.size - matchedResultIds.size);

//   function updateSelection(ids: string[]) {
//     setSelected(ids);
//     setReview(false);
//     setResults([]);
//     setCheckError("");
//   }

//   function openSourcePreview(file: FileItem) {
//     if (!src || file.is_folder) return;
//     setPreviewTarget({ accountId: src.id, fileId: file.id, fileName: file.file_name, providerName: name(src.provider), detail: size(file.file_size) });
//   }

//   function chooseSource(id: string) {
//     setPreviewTarget(null);
//     setSource(id);
//     setDestination("");
//     setFiles([]);
//     setSelected([]);
//     setResults([]);
//     setQuery("");
//     setCurrentFolder(null);
//     setReview(false);
//     setFileError("");
//     setError("");
//     setLoading(Boolean(id));
//   }

//   function retryAccounts() {
//     chooseSource("");
//     setAccounts([]);
//     setAccountError("");
//     setAccountLoading(true);
//     setAccountRefresh(n => n + 1);
//   }

//   function retryFiles() {
//     setCurrentFolder(null);
//     setQuery("");
//     setFiles([]);
//     setSelected([]);
//     setFileError("");
//     setLoading(true);
//     setFileRefresh(n => n + 1);
//   }

//   function resetTransfer() {
//     setPreviewTarget(null);
//     setSubmittedIds([]);
//     setElapsedMs(0);
//     setSelected([]);
//     setResults([]);
//     setReview(false);
//     setError("");
//   }

//   function closeConflicts() {
//     conflictDialog.current?.close();
//     setConflicts(null);
//   }

// function skipConflicts() {
//   if (!conflicts) return;

//   const ids = new Set(
//     conflicts.map(conflict => conflict.source.id)
//   );

//   const remaining = selected.filter(id => !ids.has(id));

//   closeConflicts();
//   setSelected(remaining);
//   setCheckError("");

//   if (remaining.length === 0) {
//     setReview(false);
//     return;
//   }

//   void migrate(remaining);
// }

//   async function checkBeforeCopy() {
//     if (!ready || !src || !dst || !review || running.current || checkingRef.current || conflicts || error) return;
//     checkingRef.current = true;
//     setChecking(true);
//     setCheckError("");
//     let proceed = false;
//     try {
//       const data = await read(await authenticatedFetch(
//         `/cloud-accounts/${encodeURIComponent(destination)}/files`,
//         { cache: "no-store" }
//       ));
//       if (!data.success || !Array.isArray(data.files)) throw new Error(data.message || "Could not check destination files.");
//       // The listing API does not guarantee a complete recursive inventory.
//       // A case-insensitive name match is a possible conflict, not content equality.
//       const normalize = (value: string) => value.normalize("NFC").toLowerCase();
//       const destinationTree = buildFileTree(data.files);
//       const byName = new Map<string, (DestinationItem & { locationLabel: string })[]>();
//       for (const item of data.files) {
//         if (!item || typeof item.file_name !== "string" || typeof item.is_folder !== "boolean") {
//           throw new Error("Invalid destination file listing");
//         }
//         // Folders with the same name can also be destination conflicts.
//         const key = normalize(item.file_name);
//         const matches = byName.get(key) ?? [];
//         const destinationItem: DestinationItem = item;
//         const locationLabel =
//           (typeof destinationItem.path === "string" && destinationItem.path) ||
//           (typeof destinationItem.file_path === "string" && destinationItem.file_path) ||
//           destinationTree.path(item) ||
//           "Location unavailable (parent information missing)";
//         matches.push({ ...item, locationLabel });
//         byName.set(key, matches);
//       }
//       const found: NameConflict[] = selectedFiles.flatMap(file => {
//         const matches = byName.get(normalize(file.file_name));
//         return matches?.length ? [{ source: file, matches }] : [];
//       });
//       if (found.length) setConflicts(found);
//       else proceed = true;
//     } catch (e) {
//       setCheckError(errorText(e));
//     } finally {
//       checkingRef.current = false;
//       setChecking(false);
//     }
//     if (proceed) await migrate();
//   }

//  async function migrate(fileIds: string[] = selected) {
//     if (!ready || !src || !dst || !review || running.current || checkingRef.current || error) return;
//     running.current = true;
//     transferStartRef.current = performance.now();
//     setElapsedMs(0);
//     setSubmittedIds([...fileIds]);
//     setBusy(true);
//     setError("");
//     setResults([]);
//     try {
//       const route = `${routeProvider(src.provider)}-to-${routeProvider(dst.provider)}`;
//       const data = await read(await authenticatedFetch(`/migration/${route}`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           source_account_id: source,
//           destination_account_id: destination,
//           file_ids: fileIds,
//         }),
//       }));
//       if (!Array.isArray(data.results) || !data.results.length) throw new Error("No transfer results returned");
//       setResults(data.results);
//       setReview(false);
//     } catch (e) {
//       setError(errorText(e));
//       setReview(false);
//     } finally {
//       const started = transferStartRef.current;
//       if (started !== null) setElapsedMs(performance.now() - started);
//       transferStartRef.current = null;
//       running.current = false;
//       setBusy(false);
//     }
//   }

//   return (
//     <div className={styles.layout}>
//       <Sidebar />
//       <main className={styles.main}>
//         <header className={styles.header}>
//           <div><h1>New Migration</h1><p>Configure and review transfers between your connected cloud accounts.</p></div>
//           <Link href="/cloud-accounts" className={styles.secondary}>Manage accounts →</Link>
//         </header>

//         <section className={styles.banner}>
//           <div><h2>Transfer between clouds, simply.</h2><p>Choose your accounts, select files and review before transferring.</p></div>
//           <span className={styles.bannerIcon} aria-hidden="true">⇄</span>
//         </section>

//         <ol className={styles.steps} aria-label="Migration steps">
//           {["Configure", "Review", "Transfer"].map((label, index) => (
//             <li key={label} className={index === currentStep ? styles.activeStep : styles.step} aria-current={index === currentStep ? "step" : undefined}>
//               <span className={styles.stepNumber}>{index < currentStep ? "✓" : index + 1}</span>
//               <strong>{label}</strong>
//             </li>
//           ))}
//         </ol>

//         {accountError && (
//           <div className={styles.error} role="alert">
//             <div><h3>Unable to load cloud accounts</h3><p>{accountError}. Check the FastAPI backend at {API_URL}.</p></div>
//             <button type="button" className={styles.secondary} onClick={retryAccounts}>Retry</button>
//           </div>
//         )}

//         <div className={styles.columns}>
//           <div className={styles.mainColumn}>
//             <section className={styles.card}>
//               <h2>Choose cloud accounts</h2><p className={styles.muted}>Select where the files are stored and where they should be copied.</p>
//               {!accountLoading && !accountError && accounts.length < 2 ? (
//                 <div className={styles.notice}>Connect at least two cloud accounts to start a migration. <Link href="/cloud-accounts" className={styles.textLink}>Connect accounts →</Link></div>
//               ) : null}
//               <div className={styles.cloudFlow}>
//                 <div className={styles.cloudBox}>
//                   <span className={styles.eyebrow}>SOURCE</span>
//                   <label htmlFor="source">{src ? <CloudProviderLabel provider={src.provider} size={24}>Source cloud account</CloudProviderLabel> : "Source cloud account"}</label>
//                   <select id="source" value={source} disabled={locked || accountLoading || !!accountError} onChange={e => chooseSource(e.target.value)}>
//                     <option value="">{accountLoading ? "Loading accounts…" : "Select source"}</option>
//                     {accounts.map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
//                   </select>
//                 </div>
//                 <span className={styles.arrow} aria-hidden="true">→</span>
//                 <div className={styles.cloudBox}>
//                   <span className={styles.eyebrow}>DESTINATION</span>
//                   <label htmlFor="destination">{dst ? <CloudProviderLabel provider={dst.provider} size={24}>Destination cloud account</CloudProviderLabel> : "Destination cloud account"}</label>
//                   <select id="destination" disabled={locked || !src || accountLoading || !!accountError} value={destination} onChange={e => { setDestination(e.target.value); setReview(false); setResults([]); }}>
//                     <option value="">Select destination</option>
//                     {accounts.filter(a => a.id !== source).map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
//                   </select>
//                 </div>
//               </div>
//             </section>

//             <section className={styles.card} aria-labelledby="transfer-method-heading">
//               <h2 id="transfer-method-heading">Transfer method</h2>
//               <p className={styles.muted}>Choose what happens to the original files after transfer.</p>
//               <fieldset className={transferStyles.options} aria-labelledby="transfer-method-heading" disabled={locked}>
//                 <label className={`${transferStyles.option} ${transferStyles.selected}`}>
//                   <input type="radio" name="migration-method" value="copy" checked readOnly />
//                   <span className={transferStyles.optionIcon} aria-hidden="true">▣</span>
//                   <span className={transferStyles.optionText}>
//                     <strong>Copy files</strong>
//                     <small>Keep the originals in the source account and create copies in the destination.</small>
//                   </span>
//                 </label>
//                 <label className={`${transferStyles.option} ${transferStyles.unavailable}`}>
//                   <input type="radio" name="migration-method" value="move" disabled aria-describedby="move-unavailable" />
//                   <span className={transferStyles.optionIcon} aria-hidden="true">⇄</span>
//                   <span className={transferStyles.optionText}>
//                     <strong>Move files</strong>
//                     <small>Transfer files and remove originals only after the destination copy is verified.</small>
//                     <span id="move-unavailable" className={transferStyles.badge}>Backend integration required</span>
//                   </span>
//                 </label>
//               </fieldset>
//               <p className={transferStyles.note}>Copy is currently supported. Move will be enabled when the server can safely verify and remove source files.</p>
//             </section>

//             <section className={styles.card}>
//               <div className={styles.sectionHeader}>
//                 <div><h2>Select files and browse folders</h2><p className={styles.muted}>Click a folder name to open its contents in the next column. Use checkboxes to select files across folders.</p></div>
//                 <span className={styles.count}>{selected.length} / {selectableFiles.length} selected</span>
//               </div>
//               <div className={styles.toolbar}>
//                 <input aria-label="Search files" type="search" placeholder="Search files and folders…" value={query} onChange={e => setQuery(e.target.value)} disabled={locked || loading || !files.length} />
//                 <button type="button" className={styles.secondary} disabled={locked || loading || !selectableFiles.length || allSelected} onClick={() => updateSelection(selectableFiles.map(f => f.id))}>Select all eligible files</button>
//                 <button type="button" className={styles.secondary} disabled={locked || loading || !selected.length} onClick={() => updateSelection([])}>Deselect all</button>
//               </div>
//               {source && !loading && !fileError && files.length > 0 && (
//                 <nav className={explorerStyles.breadcrumbs} aria-label="Current source folder">
//                   <button type="button" onClick={() => navigateFolder(null)} disabled={locked} aria-current={!searching && currentFolder === null ? "location" : undefined}>{src ? name(src.provider) : "Cloud"} root</button>
//                   {!searching && folderTrail.map((folder, index) => (
//                     <span className={explorerStyles.crumb} key={folder.id}>
//                       <span aria-hidden="true">/</span>
//                       <button type="button" onClick={() => navigateFolder(folder.id)} disabled={locked} aria-current={index === folderTrail.length - 1 ? "location" : undefined}>{folder.file_name}</button>
//                     </span>
//                   ))}
//                   {searching && <span className={explorerStyles.searchLabel}>/ Search results (all folders)</span>}
//                 </nav>
//               )}
//               {oversizedCount > 0 && !loading && <p className={styles.warning}>{oversizedCount} file(s) exceed the 20 MiB limit.</p>}
//               {unknownLocations > 0 && !loading && <p className={explorerStyles.warning}>{unknownLocations} item(s) have incomplete folder information. They are also shown at the root so they are not hidden.</p>}
//               {source && !loading && !fileError && files.length > 0 && <p className={explorerStyles.note}>Folder checkboxes select eligible files in the returned subfolders. The current API copies those files to the destination root; it does not create folders or preserve folder structure.</p>}
//               <div className={explorerStyles.browserFrame} aria-busy={loading}>
//                 {loading ? <div className={styles.empty} role="status"><span className={styles.spinner} /> <h3>Loading files…</h3></div>
//                   : fileError ? <div className={styles.empty} role="alert"><h3>Could not load files</h3><p>{fileError}</p><button type="button" className={styles.secondary} onClick={retryFiles}>Retry files</button></div>
//                   : !source ? <div className={styles.empty}><span aria-hidden="true" className={styles.emptyIcon}>▤</span><h3>Choose a source account</h3><p>Available files will appear here.</p></div>
//                   : !files.length ? <div className={styles.empty}><h3>No files found</h3><p>No files or folders were returned by this account.</p></div>
//                   : (
//                     <div className={explorerStyles.columnBrowser} ref={columnBrowserRef} aria-label="Cloud file browser">
//                       {columns.map(column => (
//                         <section className={explorerStyles.browserColumn} key={column.id} aria-label={column.title}>
//                           <div className={explorerStyles.columnHeader}>
//                             <strong title={column.title}>{column.title}</strong>
//                             <small>{column.items.length} {column.items.length === 1 ? "item" : "items"}</small>
//                           </div>
//                           <div className={explorerStyles.columnItems}>
//                             {!column.items.length ? <div className={explorerStyles.emptyColumn}>{searching ? "No matching items" : "This folder is empty"}</div>
//                               : column.items.map(f => {
//                                 const location = tree.path(f);
//                                 if (f.is_folder) {
//                                   const available = tree.descendants(f.id).filter(eligible);
//                                   const count = available.filter(file => selectedSet.has(file.id)).length;
//                                   const checked = available.length > 0 && count === available.length;
//                                   const partial = count > 0 && !checked;
//                                   const open = column.expanded === f.id;
//                                   return (
//                                     <div className={explorerStyles.browserRow} data-selected={checked || partial} data-open={open} key={f.id}>
//                                       <input type="checkbox" aria-label={`Select eligible files inside ${f.file_name}`} disabled={locked || available.length === 0} checked={checked} ref={input => { if (input) input.indeterminate = partial; }} onChange={e => toggleFolder(f.id, e.target.checked)} />
//                                       <button type="button" className={explorerStyles.folderLink} disabled={locked || currentFolder === f.id} onClick={() => navigateFolder(f.id)} aria-expanded={open} title={location ?? f.file_name}>
//                                         <span className={explorerStyles.folderGraphic} aria-hidden="true" />
//                                         <span className={explorerStyles.rowText}>
//                                           <strong>{f.file_name}</strong>
//                                           {(searching || !location) && <small>{location ?? "Location unavailable"}</small>}
//                                           <small>{count}/{available.length} eligible files selected</small>
//                                         </span>
//                                         <span className={explorerStyles.chevron} aria-hidden="true">›</span>
//                                       </button>
//                                     </div>
//                                   );
//                                 }
//                                 return (
//                                   <div className={explorerStyles.browserRow} data-selected={selectedSet.has(f.id)} data-unavailable={!eligible(f)} key={f.id} title={location ?? f.file_name}>
//                                     <input type="checkbox" aria-label={`Select ${f.file_name}`} disabled={locked || !eligible(f)} checked={selectedSet.has(f.id)} onChange={e => updateSelection(e.target.checked ? [...selectedSet, f.id] : selected.filter(id => id !== f.id))} />
//                                     <span className={explorerStyles.fileContent}>
//                                       <span className={explorerStyles.documentGraphic} aria-hidden="true" />
//                                       <span className={explorerStyles.rowText}><button type="button" className={previewStyles.fileLink} disabled={busy || checking} onClick={() => openSourcePreview(f)} title={`View ${f.file_name}`}>{f.file_name}</button>{(searching || !location) && <small>{location ?? "Location unavailable"}</small>}<small>{size(f.file_size)}</small>{!eligible(f) && <small className={explorerStyles.limit}>Exceeds 20 MiB</small>}</span>
//                                     </span>
//                                   </div>
//                                 );
//                               })}
//                           </div>
//                         </section>
//                       ))}
//                     </div>
//                   )}
//               </div>
//             </section>
//           </div>

//           <aside className={styles.sideColumn}>
//             <section className={styles.card}>
//               <h2>Migration summary</h2>
//               <dl className={styles.summary}>
//                 <div><dt>Source</dt><dd>{src ? <CloudProviderLabel provider={src.provider}>{name(src.provider)} — {src.account_email}</CloudProviderLabel> : "Not selected"}</dd></div>
//                 <div><dt>Destination</dt><dd>{dst ? <CloudProviderLabel provider={dst.provider}>{name(dst.provider)} — {dst.account_email}</CloudProviderLabel> : "Not selected"}</dd></div>
//                 <div><dt>Files selected</dt><dd>{selected.length}</dd></div>
//                 <div><dt>Known file size</dt><dd>{size(knownBytes)}{unknownSizes > 0 ? ` + ${unknownSizes} unknown` : ""}</dd></div>
//                 <div><dt>Transfer type</dt><dd>Copy</dd></div>
//               </dl>
//               <div className={styles.notice}><strong>Current transfer limits</strong><p>Individual files only, up to 20 MiB each. Files are copied to the destination root; original files remain unchanged. Google Docs, Sheets and Slides are exported to Office formats, including Google-to-Google copies. Folder structure migration is not yet supported.</p></div>
//               {!review && !busy && !completed && !error && <button className={styles.primary} type="button" disabled={!ready} onClick={() => { setCheckError(""); setReview(true); }}>Review migration →</button>}
//               {!ready && !review && !busy && !completed && !error && <p className={styles.helper}>Choose both accounts and at least one eligible file to continue.</p>}
//             </section>
//           </aside>
//         </div>

//         {review && !busy && (
//           <section className={styles.card} aria-label="Review migration">
//             <h2>Review and confirm</h2>
//             <div className={transferStyles.reviewNote}><strong>Transfer method: Copy</strong><span>Original files remain in the source account.</span></div>
//             <p className={styles.muted}>You are about to copy {selected.length} file(s) from <strong>{src?.account_email}</strong> to <strong>{dst?.account_email}</strong>.</p>
//             <ul className={styles.reviewFiles}>{selectedFiles.map(f => <li key={f.id}><div className={explorerStyles.itemName}><button type="button" className={previewStyles.fileLink} disabled={checking || busy} onClick={() => openSourcePreview(f)}>{f.file_name}</button><small>{tree.path(f) ?? "Location unavailable"}</small></div><span>{size(f.file_size)}</span></li>)}</ul>
//             <div className={conflictStyles.notice}>
//               <strong>Destination name check</strong>
//               <p>Before starting, SyncCloud checks names in the destination listing. Hidden folders, incomplete inventories, converted names and identical files with different names may not be detected.</p>
//             </div>
//             {checkError && <div className={conflictStyles.error} role="alert">Unable to check destination: {checkError}. No copy request was sent. Retry or edit your selection.</div>}
//             <div className={styles.actions}>
//               <button type="button" className={styles.secondary} disabled={checking} onClick={() => { setCheckError(""); setReview(false); }}>← Edit selection</button>
//               <button type="button" className={styles.primary} disabled={!ready || checking} onClick={() => void checkBeforeCopy()}>{checking ? "Checking destination…" : checkError ? "Retry check and copy" : "Confirm and copy files"}</button>
//             </div>
//           </section>
//         )}

//         <dialog ref={conflictDialog} className={conflictStyles.dialog} aria-labelledby="conflict-title" aria-describedby="conflict-description" onCancel={event => { event.preventDefault(); closeConflicts(); }}>
//           {conflicts && <>
//             <div className={conflictStyles.heading}>
//               <span className={conflictStyles.warningIcon} aria-hidden="true">!</span>
//               <div>
//                 <h2 id="conflict-title">Possible duplicate files</h2>
//                 <p id="conflict-description">{conflicts.length} selected file(s) have matching names in the destination. File contents have not been compared.</p>
//               </div>
//             </div>
//             <div className={conflictStyles.list}>
//               {conflicts.map(conflict => (
//                 <div className={conflictStyles.item} key={conflict.source.id}>
//                   <strong>{conflict.source.file_name}</strong>
//                   {conflict.matches.map((item, index) => (
//                     <p key={`${item.id}-${index}`}>
//                       {item.is_folder ? "Folder" : "File"}: {item.file_name} — {item.locationLabel}
//                     </p>
//                   ))}
//                 </div>
//               ))}
//             </div>
//             <p className={conflictStyles.caution}>Skipping is recommended. Continuing may create another copy, fail, or replace an existing item depending on provider/backend behavior.</p>
//             <div className={conflictStyles.actions}>
//               <button type="button" className={styles.secondary} onClick={closeConflicts}>Cancel</button>
//               <button type="button" className={styles.primary} onClick={skipConflicts} autoFocus>Skip matching files</button>
//               <button type="button" className={conflictStyles.continueButton} onClick={() => { closeConflicts(); void migrate(); }}>Copy anyway</button>
//             </div>
//           </>}
//         </dialog>

//         {busy && (
//           <section className={styles.card} aria-labelledby="active-transfer-heading">
//             <div className={progressStyles.heading} role="status">
//               <span className={styles.spinner} aria-hidden="true" />
//               <div><h2 id="active-transfer-heading">Transferring files…</h2><p className={styles.muted}>Waiting for the backend response. Please keep this page open.</p></div>
//             </div>
//             <div className={progressStyles.track} role="progressbar" aria-label="Transfer in progress; percentage not available"><span /></div>
//             <div className={progressStyles.metrics}>
//               <div><span>Elapsed time</span><strong className={progressStyles.timer}>{formatDuration(elapsedMs)}</strong></div>
//               <div><span>Files requested</span><strong>{submittedIds.length}</strong></div>
//               <div><span>Files transferred</span><strong>Pending update</strong></div>
//               <div><span>Files remaining</span><strong>Not reported</strong></div>
//               <div><span>Estimated time remaining</span><strong>Not available</strong></div>
//             </div>
//             <p className={progressStyles.note}>Elapsed time measures the current migration request, including network and backend waiting time. The server does not stream live file counts or progress yet.</p>
//           </section>
//         )}

//         {error && (
//           <section className={styles.error} role="alert">
//             <div><h3>Transfer outcome not confirmed</h3><p>{error}</p><p>Elapsed time before the response failed: {formatDuration(elapsedMs)}. Requested files: {submittedIds.length}.</p><p>Check the destination cloud before starting another transfer to avoid duplicate files.</p></div>
//             <button type="button" className={styles.secondary} onClick={resetTransfer}>Configure another migration</button>
//           </section>
//         )}

//         {completed && (
//           <section className={styles.card} aria-live="polite">
//             <div className={styles.sectionHeader}><div><h2>Transfer results</h2><p className={styles.muted}>{successCount} of {results.length} returned results succeeded. {results.length !== submittedIds.length ? "Result count differs from the request; check the destination." : ""}</p></div><button type="button" className={styles.secondary} onClick={resetTransfer}>New migration</button></div>
//             <div className={styles.resultStats}>
//               <div>
//                 <strong>{submittedIds.length}</strong>
//                 <span>Files requested</span>
//               </div>
//               <div>
//                 <strong>{successCount}</strong>
//                 <span>Successfully transferred</span>
//               </div>
//               <div>
//                 <strong>{formatDuration(elapsedMs)}</strong>
//                 <span>Total time taken</span>
//               </div>
//             </div>
//             {unconfirmedCount > 0 && <p className={progressStyles.warning}>Some requested file IDs could not be matched to the returned results. This does not establish that they are still transferring; verify the destination before retrying.</p>}
//             {results.map((r, index) => (
//               <div className={styles.resultRow} key={`${r.file_id}-${index}`}>
//                 <div><strong>{r.file_name || files.find(f => f.id === r.file_id)?.file_name || r.file_id}</strong>{r.error && <p>{r.error}</p>}</div>
//                 <span className={r.status === "success" ? styles.successBadge : styles.otherBadge}>{r.status}</span>
//                 {r.status === "success" && dst && typeof r.destination_file_id === "string" && r.destination_file_id.trim() && (
//                   <button type="button" className={previewStyles.viewButton} onClick={() => setPreviewTarget({ accountId: dst.id, fileId: r.destination_file_id!, fileName: r.file_name || files.find(f => f.id === r.file_id)?.file_name || r.file_id, providerName: name(dst.provider) })}>View transferred file</button>
//                 )}
//                 {r.status === "success" && !r.destination_file_id && <span className={styles.muted}>Destination preview requires file ID</span>}
//               </div>
//             ))}
//           </section>
//         )}
//         {previewTarget && <FilePreviewDialog key={`${previewTarget.accountId}:${previewTarget.fileId}`} target={previewTarget} onClose={() => setPreviewTarget(null)} />}
//       </main>
//     </div>
//   );
// }






"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import CloudProviderLabel from "../components/CloudProviderLabel";
import styles from "./page.module.css";
import transferStyles from "./transfer-method.module.css";
import conflictStyles from "./duplicate-check.module.css";
import explorerStyles from "./folder-explorer.module.css";
import progressStyles from "./transfer-progress.module.css";
import FilePreviewDialog, { type FilePreviewTarget } from "../components/FilePreviewDialog";
import previewStyles from "../components/file-preview.module.css";
import { buildFileTree, type FileItem } from "./folder-explorer";
import { authenticatedFetch } from "../../lib/api";

import {
  createTransferJob,
  type CreateTransferResponse,
} from "../../lib/transfer-api";

const API_URL = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
const MAX_FILE_SIZE = 20 * 1024 * 1024;

type Account = { id: string; provider: string; account_email: string };
type DestinationItem = FileItem & { path?: string; file_path?: string };
type NameConflict = { source: FileItem; matches: (DestinationItem & { locationLabel: string })[] };
type Result = { file_id: string; status: string; file_name?: string; error?: string; web_url?: string; destination_file_id?: string };
type ApiResponse = { detail?: unknown; message?: string; success?: boolean; accounts?: Account[]; files?: FileItem[]; results?: Result[] };

const name = (p: string) => p === "google_drive" ? "Google Drive" : p === "dropbox" ? "Dropbox" : p === "box" ? "Box" : p;
const supported = (p: string) => ["google_drive", "dropbox", "box"].includes(p);
function routeProvider(p: string): string {
  switch (p) {
    case "google_drive": return "google";
    case "dropbox": return "dropbox";
    case "box": return "box";
    default: throw new Error(`Unsupported cloud provider: ${p}`);
  }
}
const eligible = (f: FileItem) => !f.is_folder && (f.file_size ?? 0) <= MAX_FILE_SIZE;
const size = (n: number | null) => n == null ? "Unknown size" : n >= 1024 ** 2 ? (n / 1024 ** 2).toFixed(2) + " MiB" : n >= 1024 ? (n / 1024).toFixed(1) + " KiB" : n + " B";
const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";

function formatDuration(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return hours > 0
    ? `${hours}h ${String(minutes).padStart(2, "0")}m ${String(remainder).padStart(2, "0")}s`
    : `${String(minutes).padStart(2, "0")}m ${String(remainder).padStart(2, "0")}s`;
}

async function read(r: Response): Promise<ApiResponse> {
  const data: ApiResponse | null = await r.json().catch(() => null);
  if (!r.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `HTTP ${r.status}`);
  if (!data) throw new Error("Invalid response from the server");
  return data;
}

export default function MigrationPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState("");
  const [accountRefresh, setAccountRefresh] = useState(0);
  const [source, setSource] = useState("");
  const [previewTarget, setPreviewTarget] = useState<FilePreviewTarget | null>(null);
  const [destination, setDestination] = useState("");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [fileRefresh, setFileRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [isCreatingTransfer, setIsCreatingTransfer] = useState(false);
  const [persistentTransfer, setPersistentTransfer] = useState<CreateTransferResponse | null>(null);
  const [persistentTransferError, setPersistentTransferError] = useState("");
  const creatingTransferRef = useRef(false);
  const running = useRef(false);
  const transferStartRef = useRef<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [submittedIds, setSubmittedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!busy) return;
    const tick = () => {
      const started = transferStartRef.current;
      if (started !== null) setElapsedMs(performance.now() - started);
    };
    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [busy]);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [review, setReview] = useState(false);
  const [query, setQuery] = useState("");
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const columnBrowserRef = useRef<HTMLDivElement>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState("");
  const [conflicts, setConflicts] = useState<NameConflict[] | null>(null);
  const conflictDialog = useRef<HTMLDialogElement>(null);
  const checkingRef = useRef(false);

  useEffect(() => {
    const dialog = conflictDialog.current;
    if (conflicts && dialog && !dialog.open) dialog.showModal();
  }, [conflicts]);

  const src = accounts.find(a => a.id === source);
  const dst = accounts.find(a => a.id === destination);

  useEffect(() => {
    const c = new AbortController();
    authenticatedFetch("/cloud-accounts", { signal: c.signal, cache: "no-store" })
      .then(read)
      .then(data => {
        if (!Array.isArray(data.accounts)) throw new Error("Invalid account response");
        if (!c.signal.aborted) setAccounts(data.accounts.filter(a => supported(a.provider)));
      })
      .catch(e => { if (!c.signal.aborted) setAccountError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setAccountLoading(false); });
    return () => c.abort();
  }, [accountRefresh]);

  useEffect(() => {
    if (!source) return;
    const c = new AbortController();
    authenticatedFetch(`/cloud-accounts/${encodeURIComponent(source)}/files`, { signal: c.signal, cache: "no-store" })
      .then(read)
      .then(data => {
        if (!data.success) throw new Error(data.message || "File listing failed");
        if (!Array.isArray(data.files)) throw new Error("Invalid file response");
        if (!c.signal.aborted) setFiles(data.files);
      })
      .catch(e => { if (!c.signal.aborted) setFileError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [source, fileRefresh]);

  const selectableFiles = files.filter(eligible);
  const allSelected = selectableFiles.length > 0 && selectableFiles.every(f => selected.includes(f.id));
  const selectedFiles = selectableFiles.filter(f => selected.includes(f.id));
  const knownBytes = selectedFiles.reduce((sum, f) => sum + (f.file_size ?? 0), 0);
  const unknownSizes = selectedFiles.filter(f => f.file_size == null).length;
  const tree = useMemo(() => buildFileTree(files), [files]);
  const selectedSet = new Set(selected);
  const currentFolderItem = currentFolder === null ? undefined : tree.byId.get(currentFolder);
  const folderTrail = currentFolderItem ? [...(tree.ancestors(currentFolderItem) ?? []), currentFolderItem] : [];
  const searching = query.trim().length > 0;
  const unknownLocations = files.filter(file => tree.ancestors(file) === null).length;
  const oversizedCount = files.filter(file => !file.is_folder && !eligible(file)).length;
  const sortItems = (items: FileItem[]) => [...items].sort((a, b) => Number(b.is_folder) - Number(a.is_folder) || a.file_name.localeCompare(b.file_name));
  const rootFiles = sortItems(files.filter(file => file.parent_file_id === null || tree.ancestors(file) === null));
  const searchFiles = searching
    ? sortItems(files.filter(file => (tree.path(file) ?? file.file_name).toLowerCase().includes(query.trim().toLowerCase())))
    : [];
  const columns = searching
    ? [{ id: "search", title: "Search results", items: searchFiles, expanded: null }]
    : [
      { id: "root", title: src ? `${name(src.provider)} root` : "Cloud root", items: rootFiles, expanded: folderTrail[0]?.id ?? null },
      ...folderTrail.map((folder, index) => ({
        id: folder.id,
        title: folder.file_name,
        items: sortItems(tree.children.get(folder.id) ?? []),
        expanded: folderTrail[index + 1]?.id ?? null,
      })),
    ];

  useEffect(() => {
    const browser = columnBrowserRef.current;
    if (browser) browser.scrollLeft = currentFolder === null || searching ? 0 : browser.scrollWidth;
  }, [currentFolder, searching]);


  function navigateFolder(id: string | null) {
    setCurrentFolder(id);
    setQuery("");
  }

  function toggleFolder(folderId: string, checked: boolean) {
    const ids = tree.descendants(folderId).filter(eligible).map(file => file.id);
    const next = new Set(selected);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    updateSelection([...next]);
  }
  const ready = !!src && !!dst && src.id !== dst.id && selected.length > 0 &&
    selectedFiles.length === selected.length && !loading && !accountLoading && !accountError && !fileError && !busy && !isCreatingTransfer && !persistentTransfer && results.length === 0;
  const completed = results.length > 0;
  const locked = busy || checking || review || completed || isCreatingTransfer || Boolean(persistentTransfer) || Boolean(error);
  const currentStep = busy || completed || error ? 2 : review ? 1 : 0;
  const successCount = results.filter(r => r.status === "success").length;
  const submittedSet = new Set(submittedIds);
  const matchedResultIds = new Set(results.filter(result => submittedSet.has(result.file_id)).map(result => result.file_id));
  const unconfirmedCount = Math.max(0, submittedSet.size - matchedResultIds.size);

  function updateSelection(ids: string[]) {
    setPersistentTransferError("");
    setSelected(ids);
    setReview(false);
    setResults([]);
    setCheckError("");
  }

  function openSourcePreview(file: FileItem) {
    if (!src || file.is_folder) return;
    setPreviewTarget({ accountId: src.id, fileId: file.id, fileName: file.file_name, providerName: name(src.provider), detail: size(file.file_size) });
  }

  function chooseSource(id: string) {
    setPersistentTransferError("");
    setPreviewTarget(null);
    setSource(id);
    setDestination("");
    setFiles([]);
    setSelected([]);
    setResults([]);
    setQuery("");
    setCurrentFolder(null);
    setReview(false);
    setFileError("");
    setError("");
    setLoading(Boolean(id));
  }

  function retryAccounts() {
    chooseSource("");
    setAccounts([]);
    setAccountError("");
    setAccountLoading(true);
    setAccountRefresh(n => n + 1);
  }

  function retryFiles() {
    setCurrentFolder(null);
    setQuery("");
    setFiles([]);
    setSelected([]);
    setFileError("");
    setLoading(true);
    setFileRefresh(n => n + 1);
  }

  function resetTransfer() {
    setPreviewTarget(null);
    setSubmittedIds([]);
    setElapsedMs(0);
    setSelected([]);
    setResults([]);
    setReview(false);
    setError("");
  }

  function closeConflicts() {
    conflictDialog.current?.close();
    setConflicts(null);
  }

function skipConflicts() {
  if (!conflicts) return;

  const ids = new Set(
    conflicts.map(conflict => conflict.source.id)
  );

  const remaining = selected.filter(id => !ids.has(id));

  closeConflicts();
  setSelected(remaining);
  setCheckError("");

  if (remaining.length === 0) {
    setReview(false);
    return;
  }

  void migrate(remaining);
}

  async function testPersistentTransfer() {
    if (!ready || !review || !src || !dst || checkingRef.current || running.current || creatingTransferRef.current || conflicts) return;
    if (selectedFiles.length > 1000) {
      setPersistentTransferError("Select at most 1,000 files for this test.");
      return;
    }
    creatingTransferRef.current = true;
    setIsCreatingTransfer(true);
    setPersistentTransferError("");
    try {
      const job = await createTransferJob({
        source_account_id: src.id,
        destination_account_id: dst.id,
        file_ids: selectedFiles.map(file => file.id),
        transfer_mode: "copy",
        duplicate_policy: "ask",
      });
      setPersistentTransfer(job);
      setReview(false);
    } catch (e) {
      setPersistentTransferError(errorText(e));
    } finally {
      creatingTransferRef.current = false;
      setIsCreatingTransfer(false);
    }
  }

  async function checkBeforeCopy() {
    if (!ready || !src || !dst || !review || running.current || checkingRef.current || conflicts || error) return;
    checkingRef.current = true;
    setChecking(true);
    setCheckError("");
    let proceed = false;
    try {
      const data = await read(await authenticatedFetch(
        `/cloud-accounts/${encodeURIComponent(destination)}/files`,
        { cache: "no-store" }
      ));
      if (!data.success || !Array.isArray(data.files)) throw new Error(data.message || "Could not check destination files.");
      // The listing API does not guarantee a complete recursive inventory.
      // A case-insensitive name match is a possible conflict, not content equality.
      const normalize = (value: string) => value.normalize("NFC").toLowerCase();
      const destinationTree = buildFileTree(data.files);
      const byName = new Map<string, (DestinationItem & { locationLabel: string })[]>();
      for (const item of data.files) {
        if (!item || typeof item.file_name !== "string" || typeof item.is_folder !== "boolean") {
          throw new Error("Invalid destination file listing");
        }
        // Folders with the same name can also be destination conflicts.
        const key = normalize(item.file_name);
        const matches = byName.get(key) ?? [];
        const destinationItem: DestinationItem = item;
        const locationLabel =
          (typeof destinationItem.path === "string" && destinationItem.path) ||
          (typeof destinationItem.file_path === "string" && destinationItem.file_path) ||
          destinationTree.path(item) ||
          "Location unavailable (parent information missing)";
        matches.push({ ...item, locationLabel });
        byName.set(key, matches);
      }
      const found: NameConflict[] = selectedFiles.flatMap(file => {
        const matches = byName.get(normalize(file.file_name));
        return matches?.length ? [{ source: file, matches }] : [];
      });
      if (found.length) setConflicts(found);
      else proceed = true;
    } catch (e) {
      setCheckError(errorText(e));
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
    if (proceed) await migrate();
  }

 async function migrate(fileIds: string[] = selected) {
    if (!ready || !src || !dst || !review || running.current || checkingRef.current || error) return;
    running.current = true;
    transferStartRef.current = performance.now();
    setElapsedMs(0);
    setSubmittedIds([...fileIds]);
    setBusy(true);
    setError("");
    setResults([]);
    try {
      const route = `${routeProvider(src.provider)}-to-${routeProvider(dst.provider)}`;
      const data = await read(await authenticatedFetch(`/migration/${route}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_account_id: source,
          destination_account_id: destination,
          file_ids: fileIds,
        }),
      }));
      if (!Array.isArray(data.results) || !data.results.length) throw new Error("No transfer results returned");
      setResults(data.results);
      setReview(false);
    } catch (e) {
      setError(errorText(e));
      setReview(false);
    } finally {
      const started = transferStartRef.current;
      if (started !== null) setElapsedMs(performance.now() - started);
      transferStartRef.current = null;
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main}>
        <header className={styles.header}>
          <div><h1>New Migration</h1><p>Configure and review transfers between your connected cloud accounts.</p></div>
          <Link href="/cloud-accounts" className={styles.secondary}>Manage accounts →</Link>
        </header>

        <section className={styles.banner}>
          <div><h2>Transfer between clouds, simply.</h2><p>Choose your accounts, select files and review before transferring.</p></div>
          <span className={styles.bannerIcon} aria-hidden="true">⇄</span>
        </section>

        <ol className={styles.steps} aria-label="Migration steps">
          {["Configure", "Review", "Transfer"].map((label, index) => (
            <li key={label} className={index === currentStep ? styles.activeStep : styles.step} aria-current={index === currentStep ? "step" : undefined}>
              <span className={styles.stepNumber}>{index < currentStep ? "✓" : index + 1}</span>
              <strong>{label}</strong>
            </li>
          ))}
        </ol>

        {accountError && (
          <div className={styles.error} role="alert">
            <div><h3>Unable to load cloud accounts</h3><p>{accountError}. Check the FastAPI backend at {API_URL}.</p></div>
            <button type="button" className={styles.secondary} onClick={retryAccounts}>Retry</button>
          </div>
        )}

        <div className={styles.columns}>
          <div className={styles.mainColumn}>
            <section className={styles.card}>
              <h2>Choose cloud accounts</h2><p className={styles.muted}>Select where the files are stored and where they should be copied.</p>
              {!accountLoading && !accountError && accounts.length < 2 ? (
                <div className={styles.notice}>Connect at least two cloud accounts to start a migration. <Link href="/cloud-accounts" className={styles.textLink}>Connect accounts →</Link></div>
              ) : null}
              <div className={styles.cloudFlow}>
                <div className={styles.cloudBox}>
                  <span className={styles.eyebrow}>SOURCE</span>
                  <label htmlFor="source">{src ? <CloudProviderLabel provider={src.provider} size={24}>Source cloud account</CloudProviderLabel> : "Source cloud account"}</label>
                  <select id="source" value={source} disabled={locked || accountLoading || !!accountError} onChange={e => chooseSource(e.target.value)}>
                    <option value="">{accountLoading ? "Loading accounts…" : "Select source"}</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
                  </select>
                </div>
                <span className={styles.arrow} aria-hidden="true">→</span>
                <div className={styles.cloudBox}>
                  <span className={styles.eyebrow}>DESTINATION</span>
                  <label htmlFor="destination">{dst ? <CloudProviderLabel provider={dst.provider} size={24}>Destination cloud account</CloudProviderLabel> : "Destination cloud account"}</label>
                  <select id="destination" disabled={locked || !src || accountLoading || !!accountError} value={destination} onChange={e => { setDestination(e.target.value); setReview(false); setResults([]); }}>
                    <option value="">Select destination</option>
                    {accounts.filter(a => a.id !== source).map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
                  </select>
                </div>
              </div>
            </section>

            <section className={styles.card} aria-labelledby="transfer-method-heading">
              <h2 id="transfer-method-heading">Transfer method</h2>
              <p className={styles.muted}>Choose what happens to the original files after transfer.</p>
              <fieldset className={transferStyles.options} aria-labelledby="transfer-method-heading" disabled={locked}>
                <label className={`${transferStyles.option} ${transferStyles.selected}`}>
                  <input type="radio" name="migration-method" value="copy" checked readOnly />
                  <span className={transferStyles.optionIcon} aria-hidden="true">▣</span>
                  <span className={transferStyles.optionText}>
                    <strong>Copy files</strong>
                    <small>Keep the originals in the source account and create copies in the destination.</small>
                  </span>
                </label>
                <label className={`${transferStyles.option} ${transferStyles.unavailable}`}>
                  <input type="radio" name="migration-method" value="move" disabled aria-describedby="move-unavailable" />
                  <span className={transferStyles.optionIcon} aria-hidden="true">⇄</span>
                  <span className={transferStyles.optionText}>
                    <strong>Move files</strong>
                    <small>Transfer files and remove originals only after the destination copy is verified.</small>
                    <span id="move-unavailable" className={transferStyles.badge}>Backend integration required</span>
                  </span>
                </label>
              </fieldset>
              <p className={transferStyles.note}>Copy is currently supported. Move will be enabled when the server can safely verify and remove source files.</p>
            </section>

            <section className={styles.card}>
              <div className={styles.sectionHeader}>
                <div><h2>Select files and browse folders</h2><p className={styles.muted}>Click a folder name to open its contents in the next column. Use checkboxes to select files across folders.</p></div>
                <span className={styles.count}>{selected.length} / {selectableFiles.length} selected</span>
              </div>
              <div className={styles.toolbar}>
                <input aria-label="Search files" type="search" placeholder="Search files and folders…" value={query} onChange={e => setQuery(e.target.value)} disabled={locked || loading || !files.length} />
                <button type="button" className={styles.secondary} disabled={locked || loading || !selectableFiles.length || allSelected} onClick={() => updateSelection(selectableFiles.map(f => f.id))}>Select all eligible files</button>
                <button type="button" className={styles.secondary} disabled={locked || loading || !selected.length} onClick={() => updateSelection([])}>Deselect all</button>
              </div>
              {source && !loading && !fileError && files.length > 0 && (
                <nav className={explorerStyles.breadcrumbs} aria-label="Current source folder">
                  <button type="button" onClick={() => navigateFolder(null)} disabled={locked} aria-current={!searching && currentFolder === null ? "location" : undefined}>{src ? name(src.provider) : "Cloud"} root</button>
                  {!searching && folderTrail.map((folder, index) => (
                    <span className={explorerStyles.crumb} key={folder.id}>
                      <span aria-hidden="true">/</span>
                      <button type="button" onClick={() => navigateFolder(folder.id)} disabled={locked} aria-current={index === folderTrail.length - 1 ? "location" : undefined}>{folder.file_name}</button>
                    </span>
                  ))}
                  {searching && <span className={explorerStyles.searchLabel}>/ Search results (all folders)</span>}
                </nav>
              )}
              {oversizedCount > 0 && !loading && <p className={styles.warning}>{oversizedCount} file(s) exceed the 20 MiB limit.</p>}
              {unknownLocations > 0 && !loading && <p className={explorerStyles.warning}>{unknownLocations} item(s) have incomplete folder information. They are also shown at the root so they are not hidden.</p>}
              {source && !loading && !fileError && files.length > 0 && <p className={explorerStyles.note}>Folder checkboxes select eligible files in the returned subfolders. The current API copies those files to the destination root; it does not create folders or preserve folder structure.</p>}
              <div className={explorerStyles.browserFrame} aria-busy={loading}>
                {loading ? <div className={styles.empty} role="status"><span className={styles.spinner} /> <h3>Loading files…</h3></div>
                  : fileError ? <div className={styles.empty} role="alert"><h3>Could not load files</h3><p>{fileError}</p><button type="button" className={styles.secondary} onClick={retryFiles}>Retry files</button></div>
                  : !source ? <div className={styles.empty}><span aria-hidden="true" className={styles.emptyIcon}>▤</span><h3>Choose a source account</h3><p>Available files will appear here.</p></div>
                  : !files.length ? <div className={styles.empty}><h3>No files found</h3><p>No files or folders were returned by this account.</p></div>
                  : (
                    <div className={explorerStyles.columnBrowser} ref={columnBrowserRef} aria-label="Cloud file browser">
                      {columns.map(column => (
                        <section className={explorerStyles.browserColumn} key={column.id} aria-label={column.title}>
                          <div className={explorerStyles.columnHeader}>
                            <strong title={column.title}>{column.title}</strong>
                            <small>{column.items.length} {column.items.length === 1 ? "item" : "items"}</small>
                          </div>
                          <div className={explorerStyles.columnItems}>
                            {!column.items.length ? <div className={explorerStyles.emptyColumn}>{searching ? "No matching items" : "This folder is empty"}</div>
                              : column.items.map(f => {
                                const location = tree.path(f);
                                if (f.is_folder) {
                                  const available = tree.descendants(f.id).filter(eligible);
                                  const count = available.filter(file => selectedSet.has(file.id)).length;
                                  const checked = available.length > 0 && count === available.length;
                                  const partial = count > 0 && !checked;
                                  const open = column.expanded === f.id;
                                  return (
                                    <div className={explorerStyles.browserRow} data-selected={checked || partial} data-open={open} key={f.id}>
                                      <input type="checkbox" aria-label={`Select eligible files inside ${f.file_name}`} disabled={locked || available.length === 0} checked={checked} ref={input => { if (input) input.indeterminate = partial; }} onChange={e => toggleFolder(f.id, e.target.checked)} />
                                      <button type="button" className={explorerStyles.folderLink} disabled={locked || currentFolder === f.id} onClick={() => navigateFolder(f.id)} aria-expanded={open} title={location ?? f.file_name}>
                                        <span className={explorerStyles.folderGraphic} aria-hidden="true" />
                                        <span className={explorerStyles.rowText}>
                                          <strong>{f.file_name}</strong>
                                          {(searching || !location) && <small>{location ?? "Location unavailable"}</small>}
                                          <small>{count}/{available.length} eligible files selected</small>
                                        </span>
                                        <span className={explorerStyles.chevron} aria-hidden="true">›</span>
                                      </button>
                                    </div>
                                  );
                                }
                                return (
                                  <div className={explorerStyles.browserRow} data-selected={selectedSet.has(f.id)} data-unavailable={!eligible(f)} key={f.id} title={location ?? f.file_name}>
                                    <input type="checkbox" aria-label={`Select ${f.file_name}`} disabled={locked || !eligible(f)} checked={selectedSet.has(f.id)} onChange={e => updateSelection(e.target.checked ? [...selectedSet, f.id] : selected.filter(id => id !== f.id))} />
                                    <span className={explorerStyles.fileContent}>
                                      <span className={explorerStyles.documentGraphic} aria-hidden="true" />
                                      <span className={explorerStyles.rowText}><button type="button" className={previewStyles.fileLink} disabled={busy || checking} onClick={() => openSourcePreview(f)} title={`View ${f.file_name}`}>{f.file_name}</button>{(searching || !location) && <small>{location ?? "Location unavailable"}</small>}<small>{size(f.file_size)}</small>{!eligible(f) && <small className={explorerStyles.limit}>Exceeds 20 MiB</small>}</span>
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        </section>
                      ))}
                    </div>
                  )}
              </div>
            </section>
          </div>

          <aside className={styles.sideColumn}>
            <section className={styles.card}>
              <h2>Migration summary</h2>
              <dl className={styles.summary}>
                <div><dt>Source</dt><dd>{src ? <CloudProviderLabel provider={src.provider}>{name(src.provider)} — {src.account_email}</CloudProviderLabel> : "Not selected"}</dd></div>
                <div><dt>Destination</dt><dd>{dst ? <CloudProviderLabel provider={dst.provider}>{name(dst.provider)} — {dst.account_email}</CloudProviderLabel> : "Not selected"}</dd></div>
                <div><dt>Files selected</dt><dd>{selected.length}</dd></div>
                <div><dt>Known file size</dt><dd>{size(knownBytes)}{unknownSizes > 0 ? ` + ${unknownSizes} unknown` : ""}</dd></div>
                <div><dt>Transfer type</dt><dd>Copy</dd></div>
              </dl>
              <div className={styles.notice}><strong>Current transfer limits</strong><p>Individual files only, up to 20 MiB each. Files are copied to the destination root; original files remain unchanged. Google Docs, Sheets and Slides are exported to Office formats, including Google-to-Google copies. Folder structure migration is not yet supported.</p></div>
              {!review && !busy && !completed && !error && <button className={styles.primary} type="button" disabled={!ready} onClick={() => { setCheckError(""); setReview(true); }}>Review migration →</button>}
              {!ready && !review && !busy && !completed && !error && <p className={styles.helper}>Choose both accounts and at least one eligible file to continue.</p>}
            </section>
          </aside>
        </div>

        {review && !busy && (
          <section className={styles.card} aria-label="Review migration">
            <h2>Review and confirm</h2>
            <div className={transferStyles.reviewNote}><strong>Transfer method: Copy</strong><span>Original files remain in the source account.</span></div>
            <p className={styles.muted}>You are about to copy {selected.length} file(s) from <strong>{src?.account_email}</strong> to <strong>{dst?.account_email}</strong>.</p>
            <ul className={styles.reviewFiles}>{selectedFiles.map(f => <li key={f.id}><div className={explorerStyles.itemName}><button type="button" className={previewStyles.fileLink} disabled={checking || busy} onClick={() => openSourcePreview(f)}>{f.file_name}</button><small>{tree.path(f) ?? "Location unavailable"}</small></div><span>{size(f.file_size)}</span></li>)}</ul>
            <div className={conflictStyles.notice}>
              <strong>Destination name check</strong>
              <p>Before starting, SyncCloud checks names in the destination listing. Hidden folders, incomplete inventories, converted names and identical files with different names may not be detected.</p>
            </div>
            <div className={styles.notice}>
              <strong>Persistent transfer test</strong>
              <p>This saves a pending copy job only. No files are copied now. A future worker may process this job; use a small non-sensitive test file. Duplicate checking is not implemented for this test.</p>
              <button type="button" className={styles.secondary} disabled={!ready || checking || isCreatingTransfer || Boolean(conflicts)} onClick={() => void testPersistentTransfer()}>
                {isCreatingTransfer ? "Creating transfer job…" : "Test Persistent Transfer"}
              </button>
              {persistentTransferError && <p role="alert">{persistentTransferError}. If the response was lost, check existing jobs before retrying.</p>}
            </div>
            {checkError && <div className={conflictStyles.error} role="alert">Unable to check destination: {checkError}. No copy request was sent. Retry or edit your selection.</div>}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} disabled={checking || isCreatingTransfer} onClick={() => { setCheckError(""); setPersistentTransferError(""); setReview(false); }}>← Edit selection</button>
              <button type="button" className={styles.primary} disabled={!ready || checking || isCreatingTransfer} onClick={() => void checkBeforeCopy()}>{checking ? "Checking destination…" : checkError ? "Retry check and copy" : "Confirm and copy files"}</button>
            </div>
          </section>
        )}

        <dialog ref={conflictDialog} className={conflictStyles.dialog} aria-labelledby="conflict-title" aria-describedby="conflict-description" onCancel={event => { event.preventDefault(); closeConflicts(); }}>
          {conflicts && <>
            <div className={conflictStyles.heading}>
              <span className={conflictStyles.warningIcon} aria-hidden="true">!</span>
              <div>
                <h2 id="conflict-title">Possible duplicate files</h2>
                <p id="conflict-description">{conflicts.length} selected file(s) have matching names in the destination. File contents have not been compared.</p>
              </div>
            </div>
            <div className={conflictStyles.list}>
              {conflicts.map(conflict => (
                <div className={conflictStyles.item} key={conflict.source.id}>
                  <strong>{conflict.source.file_name}</strong>
                  {conflict.matches.map((item, index) => (
                    <p key={`${item.id}-${index}`}>
                      {item.is_folder ? "Folder" : "File"}: {item.file_name} — {item.locationLabel}
                    </p>
                  ))}
                </div>
              ))}
            </div>
            <p className={conflictStyles.caution}>Skipping is recommended. Continuing may create another copy, fail, or replace an existing item depending on provider/backend behavior.</p>
            <div className={conflictStyles.actions}>
              <button type="button" className={styles.secondary} onClick={closeConflicts}>Cancel</button>
              <button type="button" className={styles.primary} onClick={skipConflicts} autoFocus>Skip matching files</button>
              <button type="button" className={conflictStyles.continueButton} onClick={() => { closeConflicts(); void migrate(); }}>Copy anyway</button>
            </div>
          </>}
        </dialog>

        {persistentTransfer && (
          <section className={styles.card} aria-live="polite">
            <h2>Persistent transfer job created</h2>
            <dl className={styles.summary}>
              <div><dt>Job ID</dt><dd style={{ overflowWrap: "anywhere" }}>{persistentTransfer.job_id}</dd></div>
              <div><dt>Status at creation</dt><dd>{persistentTransfer.status}</dd></div>
              <div><dt>Files queued</dt><dd>{persistentTransfer.total_files}</dd></div>
              <div><dt>Total size</dt><dd>{size(persistentTransfer.total_bytes)}</dd></div>
            </dl>
            <p className={styles.muted}>Job saved in the database. This is not a completed file transfer.</p>
            <button type="button" className={styles.secondary} onClick={() => { setPersistentTransfer(null); setPersistentTransferError(""); resetTransfer(); }}>Configure another migration</button>
          </section>
        )}

        {busy && (
          <section className={styles.card} aria-labelledby="active-transfer-heading">
            <div className={progressStyles.heading} role="status">
              <span className={styles.spinner} aria-hidden="true" />
              <div><h2 id="active-transfer-heading">Transferring files…</h2><p className={styles.muted}>Waiting for the backend response. Please keep this page open.</p></div>
            </div>
            <div className={progressStyles.track} role="progressbar" aria-label="Transfer in progress; percentage not available"><span /></div>
            <div className={progressStyles.metrics}>
              <div><span>Elapsed time</span><strong className={progressStyles.timer}>{formatDuration(elapsedMs)}</strong></div>
              <div><span>Files requested</span><strong>{submittedIds.length}</strong></div>
              <div><span>Files transferred</span><strong>Pending update</strong></div>
              <div><span>Files remaining</span><strong>Not reported</strong></div>
              <div><span>Estimated time remaining</span><strong>Not available</strong></div>
            </div>
            <p className={progressStyles.note}>Elapsed time measures the current migration request, including network and backend waiting time. The server does not stream live file counts or progress yet.</p>
          </section>
        )}

        {error && (
          <section className={styles.error} role="alert">
            <div><h3>Transfer outcome not confirmed</h3><p>{error}</p><p>Elapsed time before the response failed: {formatDuration(elapsedMs)}. Requested files: {submittedIds.length}.</p><p>Check the destination cloud before starting another transfer to avoid duplicate files.</p></div>
            <button type="button" className={styles.secondary} onClick={resetTransfer}>Configure another migration</button>
          </section>
        )}

        {completed && (
          <section className={styles.card} aria-live="polite">
            <div className={styles.sectionHeader}><div><h2>Transfer results</h2><p className={styles.muted}>{successCount} of {results.length} returned results succeeded. {results.length !== submittedIds.length ? "Result count differs from the request; check the destination." : ""}</p></div><button type="button" className={styles.secondary} onClick={resetTransfer}>New migration</button></div>
            <div className={styles.resultStats}>
              <div>
                <strong>{submittedIds.length}</strong>
                <span>Files requested</span>
              </div>
              <div>
                <strong>{successCount}</strong>
                <span>Successfully transferred</span>
              </div>
              <div>
                <strong>{formatDuration(elapsedMs)}</strong>
                <span>Total time taken</span>
              </div>
            </div>
            {unconfirmedCount > 0 && <p className={progressStyles.warning}>Some requested file IDs could not be matched to the returned results. This does not establish that they are still transferring; verify the destination before retrying.</p>}
            {results.map((r, index) => (
              <div className={styles.resultRow} key={`${r.file_id}-${index}`}>
                <div><strong>{r.file_name || files.find(f => f.id === r.file_id)?.file_name || r.file_id}</strong>{r.error && <p>{r.error}</p>}</div>
                <span className={r.status === "success" ? styles.successBadge : styles.otherBadge}>{r.status}</span>
                {r.status === "success" && dst && typeof r.destination_file_id === "string" && r.destination_file_id.trim() && (
                  <button type="button" className={previewStyles.viewButton} onClick={() => setPreviewTarget({ accountId: dst.id, fileId: r.destination_file_id!, fileName: r.file_name || files.find(f => f.id === r.file_id)?.file_name || r.file_id, providerName: name(dst.provider) })}>View transferred file</button>
                )}
                {r.status === "success" && !r.destination_file_id && <span className={styles.muted}>Destination preview requires file ID</span>}
              </div>
            ))}
          </section>
        )}
        {previewTarget && <FilePreviewDialog key={`${previewTarget.accountId}:${previewTarget.fileId}`} target={previewTarget} onClose={() => setPreviewTarget(null)} />}
      </main>
    </div>
  );
}

