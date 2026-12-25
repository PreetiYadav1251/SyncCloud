// "use client";

// import { useEffect, useState, useRef } from "react";
// import Link from "next/link";
// import Sidebar from "../components/Sidebar";
// import styles from "./page.module.css";
// import { authenticatedFetch } from "../../lib/api";

// const API_URL = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
// const MAX_FILE_SIZE = 20 * 1024 * 1024;

// type Account = { id: string; provider: string; account_email: string };
// type FileItem = { id: string; file_name: string; is_folder: boolean; file_size: number | null };
// type Result = { file_id: string; status: string; file_name?: string; error?: string; web_url?: string };
// type ApiResponse = { detail?: unknown; message?: string; success?: boolean; accounts?: Account[]; files?: FileItem[]; results?: Result[] };

// const name = (p: string) => p === "dropbox" ? "Dropbox" : "Google Drive";
// const supported = (p: string) => p === "google_drive" || p === "dropbox";
// const eligible = (f: FileItem) => !f.is_folder && (f.file_size ?? 0) <= MAX_FILE_SIZE;
// const size = (n: number | null) => n == null ? "Unknown size" : n >= 1024 ** 2 ? (n / 1024 ** 2).toFixed(2) + " MiB" : n >= 1024 ? (n / 1024).toFixed(1) + " KiB" : n + " B";
// const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";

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
//   const [destination, setDestination] = useState("");
//   const [files, setFiles] = useState<FileItem[]>([]);
//   const [selected, setSelected] = useState<string[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [fileError, setFileError] = useState("");
//   const [fileRefresh, setFileRefresh] = useState(0);
//   const [busy, setBusy] = useState(false);
//   const running = useRef(false);
//   const [error, setError] = useState("");
//   const [results, setResults] = useState<Result[]>([]);
//   const [review, setReview] = useState(false);
//   const [query, setQuery] = useState("");

//   const src = accounts.find(a => a.id === source);
//   const dst = accounts.find(a => a.id === destination);

//   useEffect(() => {
//     const c = new AbortController();
//     fetch(`${API_URL}/cloud-accounts`, { signal: c.signal, cache: "no-store" })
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
//     fetch(`${API_URL}/cloud-accounts/${encodeURIComponent(source)}/files`, { signal: c.signal, cache: "no-store" })
//       .then(read)
//       .then(data => {
//         if (!data.success) throw new Error(data.message || "File listing failed");
//         if (!Array.isArray(data.files)) throw new Error("Invalid file response");
//         if (!c.signal.aborted) setFiles(data.files.filter(f => !f.is_folder));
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
//   const visibleFiles = files.filter(f => f.file_name.toLowerCase().includes(query.trim().toLowerCase()));
//   const ready = !!src && !!dst && src.provider !== dst.provider && selected.length > 0 &&
//     selectedFiles.length === selected.length && !loading && !accountLoading && !accountError && !fileError && !busy && results.length === 0;
//   const completed = results.length > 0;
//   const locked = busy || review || completed || Boolean(error);
//   const currentStep = busy || completed || error ? 2 : review ? 1 : 0;
//   const successCount = results.filter(r => r.status === "success").length;

//   function updateSelection(ids: string[]) {
//     setSelected(ids);
//     setReview(false);
//     setResults([]);
//   }

//   function chooseSource(id: string) {
//     setSource(id);
//     setDestination("");
//     setFiles([]);
//     setSelected([]);
//     setResults([]);
//     setQuery("");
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
//     setFiles([]);
//     setSelected([]);
//     setFileError("");
//     setLoading(true);
//     setFileRefresh(n => n + 1);
//   }

//   function resetTransfer() {
//     setSelected([]);
//     setResults([]);
//     setReview(false);
//     setError("");
//   }

//   async function migrate() {
//     if (!ready || !src || !dst || !review || running.current || error) return;
//     running.current = true;
//     setBusy(true);
//     setError("");
//     setResults([]);
//     try {
//       const route = src.provider === "google_drive" ? "google-to-dropbox" : "dropbox-to-google";
//       const data = await read(await fetch(`${API_URL}/migration/${route}`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           source_account_id: source,
//           destination_account_id: destination,
//           file_ids: selected,
//         }),
//       }));
//       if (!Array.isArray(data.results) || !data.results.length) throw new Error("No transfer results returned");
//       setResults(data.results);
//       setReview(false);
//     } catch (e) {
//       setError(errorText(e));
//       setReview(false);
//     } finally {
//       running.current = false;
//       setBusy(false);
//     }
//   }

//   return (
//     <div className={styles.layout}>
//       <Sidebar />
//       <main className={styles.main}>
//         <header className={styles.header}>
//           <div><h1>New Migration</h1><p>Copy files between your connected cloud accounts.</p></div>
//           <Link href="/cloud-accounts" className={styles.secondary}>Manage accounts →</Link>
//         </header>

//         <section className={styles.banner}>
//           <div><h2>Move between clouds, simply.</h2><p>Choose your accounts, select files and review before transferring.</p></div>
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
//               {!accountLoading && !accountError && (!accounts.some(a => a.provider === "google_drive") || !accounts.some(a => a.provider === "dropbox")) ? (
//                 <div className={styles.notice}>Connect Google Drive and Dropbox to migrate between them. <Link href="/cloud-accounts" className={styles.textLink}>Connect accounts →</Link></div>
//               ) : null}
//               <div className={styles.cloudFlow}>
//                 <div className={styles.cloudBox}>
//                   <span className={styles.eyebrow}>SOURCE</span>
//                   <label htmlFor="source">Source cloud account</label>
//                   <select id="source" value={source} disabled={locked || accountLoading || !!accountError} onChange={e => chooseSource(e.target.value)}>
//                     <option value="">{accountLoading ? "Loading accounts…" : "Select source"}</option>
//                     {accounts.map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
//                   </select>
//                 </div>
//                 <span className={styles.arrow} aria-hidden="true">→</span>
//                 <div className={styles.cloudBox}>
//                   <span className={styles.eyebrow}>DESTINATION</span>
//                   <label htmlFor="destination">Destination cloud account</label>
//                   <select id="destination" disabled={locked || !src || accountLoading || !!accountError} value={destination} onChange={e => { setDestination(e.target.value); setReview(false); setResults([]); }}>
//                     <option value="">Select destination</option>
//                     {accounts.filter(a => a.provider !== src?.provider).map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
//                   </select>
//                 </div>
//               </div>
//             </section>

//             <section className={styles.card}>
//               <div className={styles.sectionHeader}>
//                 <div><h2>Select files</h2><p className={styles.muted}>Choose files to copy from your source account.</p></div>
//                 <span className={styles.count}>{selected.length} / {selectableFiles.length} selected</span>
//               </div>
//               <div className={styles.toolbar}>
//                 <input aria-label="Search files" type="search" placeholder="Search files…" value={query} onChange={e => setQuery(e.target.value)} disabled={locked || loading || !files.length} />
//                 <button type="button" className={styles.secondary} disabled={locked || loading || !selectableFiles.length || allSelected} onClick={() => updateSelection(selectableFiles.map(f => f.id))}>Select all files</button>
//                 <button type="button" className={styles.secondary} disabled={locked || loading || !selected.length} onClick={() => updateSelection([])}>Deselect all</button>
//               </div>
//               {files.length > selectableFiles.length && !loading && <p className={styles.warning}>{files.length - selectableFiles.length} file(s) exceed the 20 MiB limit.</p>}
//               <div className={styles.fileList} aria-busy={loading}>
//                 {loading ? <div className={styles.empty} role="status"><span className={styles.spinner} /> <h3>Loading files…</h3></div>
//                   : fileError ? <div className={styles.empty} role="alert"><h3>Could not load files</h3><p>{fileError}</p><button type="button" className={styles.secondary} onClick={retryFiles}>Retry files</button></div>
//                   : !source ? <div className={styles.empty}><span aria-hidden="true" className={styles.emptyIcon}>▤</span><h3>Choose a source account</h3><p>Available files will appear here.</p></div>
//                   : !files.length ? <div className={styles.empty}><h3>No files found</h3><p>No individual files were returned by this account.</p></div>
//                   : !visibleFiles.length ? <div className={styles.empty}><h3>No matching files</h3><p>Try another search.</p></div>
//                   : visibleFiles.map(f => (
//                     <label className={styles.fileRow} key={f.id}>
//                       <input type="checkbox" disabled={locked || !eligible(f)} checked={selected.includes(f.id)} onChange={e => updateSelection(e.target.checked ? [...selected, f.id] : selected.filter(id => id !== f.id))} />
//                       <span className={styles.fileIcon} aria-hidden="true">▤</span>
//                       <span className={styles.fileName}>{f.file_name}{!eligible(f) && <small>Exceeds 20 MiB</small>}</span>
//                       <span className={styles.fileSize}>{size(f.file_size)}</span>
//                     </label>
//                   ))}
//               </div>
//             </section>
//           </div>

//           <aside className={styles.sideColumn}>
//             <section className={styles.card}>
//               <h2>Migration summary</h2>
//               <dl className={styles.summary}>
//                 <div><dt>Source</dt><dd>{src ? name(src.provider) : "Not selected"}</dd></div>
//                 <div><dt>Destination</dt><dd>{dst ? name(dst.provider) : "Not selected"}</dd></div>
//                 <div><dt>Files selected</dt><dd>{selected.length}</dd></div>
//                 <div><dt>Known file size</dt><dd>{size(knownBytes)}{unknownSizes > 0 ? ` + ${unknownSizes} unknown` : ""}</dd></div>
//                 <div><dt>Transfer type</dt><dd>Copy</dd></div>
//               </dl>
//               <div className={styles.notice}><strong>Current transfer limits</strong><p>Individual files only, up to 20 MiB each. Files are copied to the destination root; original files remain unchanged. Folder structure migration is not yet supported by this flow.</p></div>
//               {!review && !busy && !completed && !error && <button className={styles.primary} type="button" disabled={!ready} onClick={() => setReview(true)}>Review migration →</button>}
//               {!ready && !review && !busy && !completed && !error && <p className={styles.helper}>Choose both accounts and at least one eligible file to continue.</p>}
//             </section>
//           </aside>
//         </div>

//         {review && !busy && (
//           <section className={styles.card} aria-label="Review migration">
//             <h2>Review and confirm</h2>
//             <p className={styles.muted}>You are about to copy {selected.length} file(s) from <strong>{src?.account_email}</strong> to <strong>{dst?.account_email}</strong>.</p>
//             <ul className={styles.reviewFiles}>{selectedFiles.map(f => <li key={f.id}>{f.file_name} <span>{size(f.file_size)}</span></li>)}</ul>
//             <div className={styles.actions}>
//               <button type="button" className={styles.secondary} onClick={() => setReview(false)}>← Edit selection</button>
//               <button type="button" className={styles.primary} disabled={!ready} onClick={() => void migrate()}>Confirm and start migration</button>
//             </div>
//           </section>
//         )}

//         {busy && <section className={styles.card} role="status"><div className={styles.transferRow}><span className={styles.spinner} /><div><h2>Transferring files…</h2><p className={styles.muted}>Waiting for the backend response. Please keep this page open.</p></div></div></section>}

//         {error && (
//           <section className={styles.error} role="alert">
//             <div><h3>Transfer outcome not confirmed</h3><p>{error}</p><p>Check the destination cloud before starting another transfer to avoid duplicate files.</p></div>
//             <button type="button" className={styles.secondary} onClick={resetTransfer}>Configure another migration</button>
//           </section>
//         )}

//         {completed && (
//           <section className={styles.card} aria-live="polite">
//             <div className={styles.sectionHeader}><div><h2>Transfer results</h2><p className={styles.muted}>{successCount} of {results.length} returned results succeeded. {results.length !== selected.length ? "Result count differs from the selection; check the destination." : ""}</p></div><button type="button" className={styles.secondary} onClick={resetTransfer}>New migration</button></div>
//             <div className={styles.resultStats}>
//               <div><strong>{selected.length}</strong><span>Requested</span></div>
//               <div><strong>{successCount}</strong><span>Succeeded</span></div>
//               <div><strong>{results.length - successCount}</strong><span>Other results</span></div>
//             </div>
//             {results.map((r, index) => (
//               <div className={styles.resultRow} key={`${r.file_id}-${index}`}>
//                 <div><strong>{r.file_name || files.find(f => f.id === r.file_id)?.file_name || r.file_id}</strong>{r.error && <p>{r.error}</p>}</div>
//                 <span className={r.status === "success" ? styles.successBadge : styles.otherBadge}>{r.status}</span>
//                 {r.web_url && /^https?:\/\//i.test(r.web_url) && <a className={styles.textLink} href={r.web_url} target="_blank" rel="noreferrer">Open ↗</a>}
//               </div>
//             ))}
//           </section>
//         )}
//       </main>
//     </div>
//   );
// }





"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import styles from "./page.module.css";
import { authenticatedFetch } from "../../lib/api";

const API_URL = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
const MAX_FILE_SIZE = 20 * 1024 * 1024;

type Account = { id: string; provider: string; account_email: string };
type FileItem = { id: string; file_name: string; is_folder: boolean; file_size: number | null };
type Result = { file_id: string; status: string; file_name?: string; error?: string; web_url?: string };
type ApiResponse = { detail?: unknown; message?: string; success?: boolean; accounts?: Account[]; files?: FileItem[]; results?: Result[] };

const name = (p: string) => p === "dropbox" ? "Dropbox" : "Google Drive";
const supported = (p: string) => p === "google_drive" || p === "dropbox";
const eligible = (f: FileItem) => !f.is_folder && (f.file_size ?? 0) <= MAX_FILE_SIZE;
const size = (n: number | null) => n == null ? "Unknown size" : n >= 1024 ** 2 ? (n / 1024 ** 2).toFixed(2) + " MiB" : n >= 1024 ? (n / 1024).toFixed(1) + " KiB" : n + " B";
const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";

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
  const [destination, setDestination] = useState("");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [fileRefresh, setFileRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [review, setReview] = useState(false);
  const [query, setQuery] = useState("");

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
        if (!c.signal.aborted) setFiles(data.files.filter(f => !f.is_folder));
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
  const visibleFiles = files.filter(f => f.file_name.toLowerCase().includes(query.trim().toLowerCase()));
  const ready = !!src && !!dst && src.provider !== dst.provider && selected.length > 0 &&
    selectedFiles.length === selected.length && !loading && !accountLoading && !accountError && !fileError && !busy && results.length === 0;
  const completed = results.length > 0;
  const locked = busy || review || completed || Boolean(error);
  const currentStep = busy || completed || error ? 2 : review ? 1 : 0;
  const successCount = results.filter(r => r.status === "success").length;

  function updateSelection(ids: string[]) {
    setSelected(ids);
    setReview(false);
    setResults([]);
  }

  function chooseSource(id: string) {
    setSource(id);
    setDestination("");
    setFiles([]);
    setSelected([]);
    setResults([]);
    setQuery("");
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
    setFiles([]);
    setSelected([]);
    setFileError("");
    setLoading(true);
    setFileRefresh(n => n + 1);
  }

  function resetTransfer() {
    setSelected([]);
    setResults([]);
    setReview(false);
    setError("");
  }

  async function migrate() {
    if (!ready || !src || !dst || !review || running.current || error) return;
    running.current = true;
    setBusy(true);
    setError("");
    setResults([]);
    try {
      const route = src.provider === "google_drive" ? "google-to-dropbox" : "dropbox-to-google";
      const data = await read(await authenticatedFetch(`/migration/${route}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_account_id: source,
          destination_account_id: destination,
          file_ids: selected,
        }),
      }));
      if (!Array.isArray(data.results) || !data.results.length) throw new Error("No transfer results returned");
      setResults(data.results);
      setReview(false);
    } catch (e) {
      setError(errorText(e));
      setReview(false);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main}>
        <header className={styles.header}>
          <div><h1>New Migration</h1><p>Copy files between your connected cloud accounts.</p></div>
          <Link href="/cloud-accounts" className={styles.secondary}>Manage accounts →</Link>
        </header>

        <section className={styles.banner}>
          <div><h2>Move between clouds, simply.</h2><p>Choose your accounts, select files and review before transferring.</p></div>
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
              {!accountLoading && !accountError && (!accounts.some(a => a.provider === "google_drive") || !accounts.some(a => a.provider === "dropbox")) ? (
                <div className={styles.notice}>Connect Google Drive and Dropbox to migrate between them. <Link href="/cloud-accounts" className={styles.textLink}>Connect accounts →</Link></div>
              ) : null}
              <div className={styles.cloudFlow}>
                <div className={styles.cloudBox}>
                  <span className={styles.eyebrow}>SOURCE</span>
                  <label htmlFor="source">Source cloud account</label>
                  <select id="source" value={source} disabled={locked || accountLoading || !!accountError} onChange={e => chooseSource(e.target.value)}>
                    <option value="">{accountLoading ? "Loading accounts…" : "Select source"}</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
                  </select>
                </div>
                <span className={styles.arrow} aria-hidden="true">→</span>
                <div className={styles.cloudBox}>
                  <span className={styles.eyebrow}>DESTINATION</span>
                  <label htmlFor="destination">Destination cloud account</label>
                  <select id="destination" disabled={locked || !src || accountLoading || !!accountError} value={destination} onChange={e => { setDestination(e.target.value); setReview(false); setResults([]); }}>
                    <option value="">Select destination</option>
                    {accounts.filter(a => a.provider !== src?.provider).map(a => <option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}
                  </select>
                </div>
              </div>
            </section>

            <section className={styles.card}>
              <div className={styles.sectionHeader}>
                <div><h2>Select files</h2><p className={styles.muted}>Choose files to copy from your source account.</p></div>
                <span className={styles.count}>{selected.length} / {selectableFiles.length} selected</span>
              </div>
              <div className={styles.toolbar}>
                <input aria-label="Search files" type="search" placeholder="Search files…" value={query} onChange={e => setQuery(e.target.value)} disabled={locked || loading || !files.length} />
                <button type="button" className={styles.secondary} disabled={locked || loading || !selectableFiles.length || allSelected} onClick={() => updateSelection(selectableFiles.map(f => f.id))}>Select all files</button>
                <button type="button" className={styles.secondary} disabled={locked || loading || !selected.length} onClick={() => updateSelection([])}>Deselect all</button>
              </div>
              {files.length > selectableFiles.length && !loading && <p className={styles.warning}>{files.length - selectableFiles.length} file(s) exceed the 20 MiB limit.</p>}
              <div className={styles.fileList} aria-busy={loading}>
                {loading ? <div className={styles.empty} role="status"><span className={styles.spinner} /> <h3>Loading files…</h3></div>
                  : fileError ? <div className={styles.empty} role="alert"><h3>Could not load files</h3><p>{fileError}</p><button type="button" className={styles.secondary} onClick={retryFiles}>Retry files</button></div>
                  : !source ? <div className={styles.empty}><span aria-hidden="true" className={styles.emptyIcon}>▤</span><h3>Choose a source account</h3><p>Available files will appear here.</p></div>
                  : !files.length ? <div className={styles.empty}><h3>No files found</h3><p>No individual files were returned by this account.</p></div>
                  : !visibleFiles.length ? <div className={styles.empty}><h3>No matching files</h3><p>Try another search.</p></div>
                  : visibleFiles.map(f => (
                    <label className={styles.fileRow} key={f.id}>
                      <input type="checkbox" disabled={locked || !eligible(f)} checked={selected.includes(f.id)} onChange={e => updateSelection(e.target.checked ? [...selected, f.id] : selected.filter(id => id !== f.id))} />
                      <span className={styles.fileIcon} aria-hidden="true">▤</span>
                      <span className={styles.fileName}>{f.file_name}{!eligible(f) && <small>Exceeds 20 MiB</small>}</span>
                      <span className={styles.fileSize}>{size(f.file_size)}</span>
                    </label>
                  ))}
              </div>
            </section>
          </div>

          <aside className={styles.sideColumn}>
            <section className={styles.card}>
              <h2>Migration summary</h2>
              <dl className={styles.summary}>
                <div><dt>Source</dt><dd>{src ? name(src.provider) : "Not selected"}</dd></div>
                <div><dt>Destination</dt><dd>{dst ? name(dst.provider) : "Not selected"}</dd></div>
                <div><dt>Files selected</dt><dd>{selected.length}</dd></div>
                <div><dt>Known file size</dt><dd>{size(knownBytes)}{unknownSizes > 0 ? ` + ${unknownSizes} unknown` : ""}</dd></div>
                <div><dt>Transfer type</dt><dd>Copy</dd></div>
              </dl>
              <div className={styles.notice}><strong>Current transfer limits</strong><p>Individual files only, up to 20 MiB each. Files are copied to the destination root; original files remain unchanged. Folder structure migration is not yet supported by this flow.</p></div>
              {!review && !busy && !completed && !error && <button className={styles.primary} type="button" disabled={!ready} onClick={() => setReview(true)}>Review migration →</button>}
              {!ready && !review && !busy && !completed && !error && <p className={styles.helper}>Choose both accounts and at least one eligible file to continue.</p>}
            </section>
          </aside>
        </div>

        {review && !busy && (
          <section className={styles.card} aria-label="Review migration">
            <h2>Review and confirm</h2>
            <p className={styles.muted}>You are about to copy {selected.length} file(s) from <strong>{src?.account_email}</strong> to <strong>{dst?.account_email}</strong>.</p>
            <ul className={styles.reviewFiles}>{selectedFiles.map(f => <li key={f.id}>{f.file_name} <span>{size(f.file_size)}</span></li>)}</ul>
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={() => setReview(false)}>← Edit selection</button>
              <button type="button" className={styles.primary} disabled={!ready} onClick={() => void migrate()}>Confirm and start migration</button>
            </div>
          </section>
        )}

        {busy && <section className={styles.card} role="status"><div className={styles.transferRow}><span className={styles.spinner} /><div><h2>Transferring files…</h2><p className={styles.muted}>Waiting for the backend response. Please keep this page open.</p></div></div></section>}

        {error && (
          <section className={styles.error} role="alert">
            <div><h3>Transfer outcome not confirmed</h3><p>{error}</p><p>Check the destination cloud before starting another transfer to avoid duplicate files.</p></div>
            <button type="button" className={styles.secondary} onClick={resetTransfer}>Configure another migration</button>
          </section>
        )}

        {completed && (
          <section className={styles.card} aria-live="polite">
            <div className={styles.sectionHeader}><div><h2>Transfer results</h2><p className={styles.muted}>{successCount} of {results.length} returned results succeeded. {results.length !== selected.length ? "Result count differs from the selection; check the destination." : ""}</p></div><button type="button" className={styles.secondary} onClick={resetTransfer}>New migration</button></div>
            <div className={styles.resultStats}>
              <div><strong>{selected.length}</strong><span>Requested</span></div>
              <div><strong>{successCount}</strong><span>Succeeded</span></div>
              <div><strong>{results.length - successCount}</strong><span>Other results</span></div>
            </div>
            {results.map((r, index) => (
              <div className={styles.resultRow} key={`${r.file_id}-${index}`}>
                <div><strong>{r.file_name || files.find(f => f.id === r.file_id)?.file_name || r.file_id}</strong>{r.error && <p>{r.error}</p>}</div>
                <span className={r.status === "success" ? styles.successBadge : styles.otherBadge}>{r.status}</span>
                {r.web_url && /^https?:\/\//i.test(r.web_url) && <a className={styles.textLink} href={r.web_url} target="_blank" rel="noreferrer">Open ↗</a>}
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

