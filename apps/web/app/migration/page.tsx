// "use client";

// import { useState } from "react";
// import Link from "next/link";

// export default function MigrationPage() {
//   const [source, setSource] = useState("");
//   const [destination, setDestination] = useState("");
//   const [resource, setResource] = useState("");
//   const [migrationType, setMigrationType] = useState("Copy");

//   const handleMigration = () => {
//     if (!source || !destination || !resource) {
//       alert("Please select source, destination and resource.");
//       return;
//     }

//     if (source === destination) {
//       alert("Source and destination cloud cannot be the same.");
//       return;
//     }

//     alert(
//       `Migration configured successfully!\n\n${source} → ${destination}\nResource: ${resource}\nType: ${migrationType}`
//     );
//   };

//   return (
//     <main className="migration-page">

//       {/* HEADER */}
//       <header className="page-header">
//         <div>
//           <h1>🔄 Transfers & Migration</h1>
//           <p>
//             Move your cloud resources securely between different providers.
//           </p>
//         </div>

//         <Link href="/dashboard" className="back-btn">
//           ← Dashboard
//         </Link>
//       </header>

//       {/* PROGRESS */}
//       <section className="progress-section">

//         <div className="progress-step active">
//           <div className="step-number">1</div>
//           <div>
//             <strong>Configure</strong>
//             <span>Select migration settings</span>
//           </div>
//         </div>

//         <div className="progress-line"></div>

//         <div className="progress-step">
//           <div className="step-number">2</div>
//           <div>
//             <strong>Review</strong>
//             <span>Check migration details</span>
//           </div>
//         </div>

//         <div className="progress-line"></div>

//         <div className="progress-step">
//           <div className="step-number">3</div>
//           <div>
//             <strong>Migrate</strong>
//             <span>Start the migration</span>
//           </div>
//         </div>

//       </section>

//       {/* MIGRATION CONFIGURATION */}
//       <section className="migration-card">

//         <div className="card-heading">
//           <div>
//             <h2>Create New Migration</h2>
//             <p>
//               Configure the source, destination and resources you want to
//               migrate.
//             </p>
//           </div>

//           <span className="migration-icon">🚀</span>
//         </div>

//         {/* SOURCE + DESTINATION */}
//         <div className="cloud-flow">

//           <div className="cloud-box">

//             <label>Source Cloud</label>

//             <select
//               value={source}
//               onChange={(e) => setSource(e.target.value)}
//             >
//               <option value="">Select source cloud</option>
//               <option value="AWS">Amazon Web Services</option>
//               <option value="Azure">Microsoft Azure</option>
//               <option value="Google Cloud">Google Cloud</option>
//             </select>

//             <small>
//               The cloud from which your resources will be moved.
//             </small>

//           </div>

//           <div className="arrow">→</div>

//           <div className="cloud-box">

//             <label>Destination Cloud</label>

//             <select
//               value={destination}
//               onChange={(e) => setDestination(e.target.value)}
//             >
//               <option value="">Select destination cloud</option>
//               <option value="AWS">Amazon Web Services</option>
//               <option value="Azure">Microsoft Azure</option>
//               <option value="Google Cloud">Google Cloud</option>
//             </select>

//             <small>
//               The cloud where your resources will be transferred.
//             </small>

//           </div>

//         </div>

//         {/* RESOURCE */}
//         <div className="form-group">

//           <label>Resource Type</label>

//           <select
//             value={resource}
//             onChange={(e) => setResource(e.target.value)}
//           >
//             <option value="">Select resource</option>
//             <option value="Files">Files & Documents</option>
//             <option value="Storage">Cloud Storage</option>
//             <option value="Database">Database</option>
//             <option value="Virtual Machines">Virtual Machines</option>
//             <option value="Applications">Applications</option>
//           </select>

//         </div>

//         {/* MIGRATION TYPE */}
//         <div className="form-group">

//           <label>Migration Type</label>

//           <div className="migration-options">

//             <label
//               className={
//                 migrationType === "Copy"
//                   ? "migration-option selected"
//                   : "migration-option"
//               }
//             >
//               <input
//                 type="radio"
//                 name="migrationType"
//                 value="Copy"
//                 checked={migrationType === "Copy"}
//                 onChange={(e) => setMigrationType(e.target.value)}
//               />

//               <div>
//                 <strong>Copy</strong>
//                 <span>
//                   Create a copy in the destination cloud while keeping the
//                   original resource.
//                 </span>
//               </div>
//             </label>

//             <label
//               className={
//                 migrationType === "Move"
//                   ? "migration-option selected"
//                   : "migration-option"
//               }
//             >
//               <input
//                 type="radio"
//                 name="migrationType"
//                 value="Move"
//                 checked={migrationType === "Move"}
//                 onChange={(e) => setMigrationType(e.target.value)}
//               />

//               <div>
//                 <strong>Move</strong>
//                 <span>
//                   Transfer the resource and remove the original after a
//                   successful migration.
//                 </span>
//               </div>
//             </label>

//           </div>

//         </div>

//         {/* OPTIONS */}
//         <div className="options-section">

//           <h3>Migration Options</h3>

//           <label className="checkbox-row">
//             <input type="checkbox" />
//             <span>
//               <strong>Enable data validation</strong>
//               <small>
//                 Verify transferred data after migration.
//               </small>
//             </span>
//           </label>

//           <label className="checkbox-row">
//             <input type="checkbox" />
//             <span>
//               <strong>Enable automatic retry</strong>
//               <small>
//                 Automatically retry failed transfers.
//               </small>
//             </span>
//           </label>

//         </div>

//         {/* BUTTON */}
//         <div className="action-area">

//           <button
//             className="start-btn"
//             onClick={handleMigration}
//           >
//             Start Migration →
//           </button>

//         </div>

//       </section>

//       {/* INFORMATION CARDS */}
//       <section className="info-grid">

//         <div className="info-card">
//           <span>🔐</span>
//           <div>
//             <h3>Secure Transfer</h3>
//             <p>
//               Migration data will be transferred through secure connections.
//             </p>
//           </div>
//         </div>

//         <div className="info-card">
//           <span>📊</span>
//           <div>
//             <h3>Migration Tracking</h3>
//             <p>
//               Monitor migration progress and status from your dashboard.
//             </p>
//           </div>
//         </div>

//         <div className="info-card">
//           <span>🤖</span>
//           <div>
//             <h3>AI Assisted</h3>
//             <p>
//               AI-based analysis can help optimize migration decisions.
//             </p>
//           </div>
//         </div>

//       </section>

//       <style jsx>{`

//         .migration-page {
//           min-height: 100vh;
//           background: #f5f8fc;
//           color: #172033;
//           padding: 0 50px 60px;
//           font-family: Arial, sans-serif;
//         }

//         /* HEADER */

//         .page-header {
//           min-height: 90px;
//           margin: 0 -50px;
//           padding: 0 50px;
//           background: white;
//           border-bottom: 1px solid #e1e7ef;

//           display: flex;
//           justify-content: space-between;
//           align-items: center;
//         }

//         .page-header h1 {
//           margin: 0;
//           font-size: 27px;
//         }

//         .page-header p {
//           margin: 6px 0 0;
//           color: #687386;
//           font-size: 14px;
//         }

//         .back-btn {
//           text-decoration: none;
//           border: 1px solid #1769e0;
//           color: #1769e0;
//           padding: 9px 17px;
//           border-radius: 7px;
//           font-size: 14px;
//           font-weight: 600;
//         }

//         .back-btn:hover {
//           background: #1769e0;
//           color: white;
//         }

//         /* PROGRESS */

//         .progress-section {
//           background: white;
//           border: 1px solid #e2e8f0;
//           border-radius: 12px;

//           margin-top: 30px;
//           padding: 20px 25px;

//           display: flex;
//           align-items: center;
//         }

//         .progress-step {
//           display: flex;
//           align-items: center;
//           gap: 10px;
//           min-width: 180px;
//         }

//         .step-number {
//           width: 32px;
//           height: 32px;
//           border-radius: 50%;

//           display: flex;
//           align-items: center;
//           justify-content: center;

//           background: #e8eef7;
//           color: #687386;
//           font-weight: 700;
//           font-size: 13px;
//         }

//         .progress-step.active .step-number {
//           background: #1769e0;
//           color: white;
//         }

//         .progress-step strong {
//           display: block;
//           font-size: 13px;
//         }

//         .progress-step span {
//           display: block;
//           margin-top: 3px;
//           color: #8993a3;
//           font-size: 11px;
//         }

//         .progress-line {
//           height: 1px;
//           background: #dfe5ed;
//           flex: 1;
//           margin: 0 20px;
//         }

//         /* MAIN CARD */

//         .migration-card {
//           background: white;
//           border: 1px solid #e2e8f0;
//           border-radius: 14px;

//           margin-top: 25px;
//           padding: 30px;

//           box-shadow: 0 4px 15px rgba(20, 50, 90, 0.04);
//         }

//         .card-heading {
//           display: flex;
//           justify-content: space-between;
//           align-items: center;

//           padding-bottom: 25px;
//           border-bottom: 1px solid #edf1f5;
//         }

//         .card-heading h2 {
//           margin: 0;
//           font-size: 22px;
//         }

//         .card-heading p {
//           margin: 6px 0 0;
//           color: #687386;
//           font-size: 13px;
//         }

//         .migration-icon {
//           width: 50px;
//           height: 50px;
//           background: #eef5ff;
//           border-radius: 11px;

//           display: flex;
//           align-items: center;
//           justify-content: center;

//           font-size: 25px;
//         }

//         /* CLOUD FLOW */

//         .cloud-flow {
//           display: grid;
//           grid-template-columns: 1fr 60px 1fr;
//           align-items: center;
//           gap: 15px;

//           margin-top: 28px;
//         }

//         .cloud-box {
//           border: 1px solid #dfe5ed;
//           border-radius: 10px;
//           padding: 20px;
//         }

//         .cloud-box label,
//         .form-group > label {
//           display: block;
//           font-size: 13px;
//           font-weight: 700;
//           margin-bottom: 9px;
//         }

//         select {
//           width: 100%;
//           padding: 11px 12px;
//           border: 1px solid #d5dde8;
//           border-radius: 7px;

//           background: white;
//           color: #172033;

//           font-size: 13px;
//           outline: none;
//         }

//         select:focus {
//           border-color: #1769e0;
//         }

//         .cloud-box small {
//           display: block;
//           margin-top: 8px;
//           color: #8993a3;
//           font-size: 11px;
//           line-height: 1.4;
//         }

//         .arrow {
//           width: 45px;
//           height: 45px;

//           border-radius: 50%;
//           background: #eef5ff;
//           color: #1769e0;

//           display: flex;
//           align-items: center;
//           justify-content: center;

//           font-size: 23px;
//           font-weight: 700;
//         }

//         /* FORM */

//         .form-group {
//           margin-top: 25px;
//         }

//         /* MIGRATION TYPE */

//         .migration-options {
//           display: grid;
//           grid-template-columns: 1fr 1fr;
//           gap: 15px;
//         }

//         .migration-option {
//           border: 1px solid #dfe5ed;
//           border-radius: 9px;

//           padding: 17px;

//           display: flex;
//           align-items: flex-start;
//           gap: 12px;

//           cursor: pointer;
//         }

//         .migration-option.selected {
//           border-color: #1769e0;
//           background: #f5f9ff;
//         }

//         .migration-option input {
//           margin-top: 3px;
//         }

//         .migration-option strong {
//           display: block;
//           font-size: 13px;
//         }

//         .migration-option span {
//           display: block;
//           margin-top: 5px;

//           color: #687386;
//           font-size: 11px;
//           line-height: 1.5;
//         }

//         /* OPTIONS */

//         .options-section {
//           margin-top: 28px;
//           border-top: 1px solid #edf1f5;
//           padding-top: 25px;
//         }

//         .options-section h3 {
//           margin: 0 0 15px;
//           font-size: 14px;
//         }

//         .checkbox-row {
//           display: flex;
//           align-items: flex-start;
//           gap: 10px;

//           margin-bottom: 13px;
//           cursor: pointer;
//         }

//         .checkbox-row input {
//           margin-top: 2px;
//         }

//         .checkbox-row strong {
//           display: block;
//           font-size: 12px;
//         }

//         .checkbox-row small {
//           display: block;
//           margin-top: 3px;
//           color: #8993a3;
//           font-size: 11px;
//         }

//         /* ACTION */

//         .action-area {
//           display: flex;
//           justify-content: flex-end;

//           margin-top: 25px;
//           padding-top: 20px;

//           border-top: 1px solid #edf1f5;
//         }

//         .start-btn {
//           border: none;
//           background: #1769e0;
//           color: white;

//           padding: 12px 22px;
//           border-radius: 7px;

//           font-size: 13px;
//           font-weight: 700;

//           cursor: pointer;
//         }

//         .start-btn:hover {
//           background: #0d58c5;
//         }

//         /* INFO */

//         .info-grid {
//           display: grid;
//           grid-template-columns: repeat(3, 1fr);
//           gap: 18px;
//           margin-top: 25px;
//         }

//         .info-card {
//           background: white;
//           border: 1px solid #e2e8f0;
//           border-radius: 11px;

//           padding: 20px;

//           display: flex;
//           gap: 13px;
//         }

//         .info-card > span {
//           font-size: 24px;
//         }

//         .info-card h3 {
//           margin: 0 0 5px;
//           font-size: 13px;
//         }

//         .info-card p {
//           margin: 0;
//           color: #687386;
//           font-size: 11px;
//           line-height: 1.5;
//         }

//         /* RESPONSIVE */

//         @media (max-width: 850px) {

//           .migration-page {
//             padding: 0 20px 40px;
//           }

//           .page-header {
//             margin: 0 -20px;
//             padding: 0 20px;
//           }

//           .progress-section {
//             flex-direction: column;
//             align-items: flex-start;
//             gap: 15px;
//           }

//           .progress-line {
//             width: 1px;
//             height: 15px;
//             margin: 0 0 0 15px;
//           }

//           .cloud-flow {
//             grid-template-columns: 1fr;
//           }

//           .arrow {
//             transform: rotate(90deg);
//             margin: auto;
//           }

//           .migration-options {
//             grid-template-columns: 1fr;
//           }

//           .info-grid {
//             grid-template-columns: 1fr;
//           }

//         }

//       `}</style>

//     </main>
//   );
// }



// "use client";
// import { useEffect, useState } from "react";
// import Link from "next/link";
// const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
// type Account = { id: string; provider: string; account_email: string };
// type FileItem = { id: string; file_name: string; is_folder: boolean; file_size: number | null };
// type Result = { file_id: string; status: string; file_name?: string; error?: string; web_url?: string };
// const name = (p: string) => p === "dropbox" ? "Dropbox" : "Google Drive";
// type ApiResponse = { detail?: unknown; message?: string; success?: boolean; accounts?: Account[]; files?: FileItem[]; results?: Result[] };
// async function read(r: Response): Promise<ApiResponse> {
//   const data: ApiResponse = await r.json();
//   if (!r.ok) throw new Error(typeof data.detail === "string" ? data.detail : `HTTP ${r.status}`);
//   return data;
// }
// export default function MigrationPage() {
//  const [accounts,setAccounts] = useState<Account[]>([]);
//  const [source,setSource] = useState(""); const [destination,setDestination] = useState("");
//  const [files,setFiles] = useState<FileItem[]>([]); const [selected,setSelected] = useState<string[]>([]);
//  const [loading,setLoading] = useState(false); const [busy,setBusy] = useState(false);
//  const [error,setError] = useState(""); const [results,setResults] = useState<Result[]>([]);
//  const [review,setReview] = useState(false);
//  const src=accounts.find(a=>a.id===source); const dst=accounts.find(a=>a.id===destination);
//  useEffect(()=>{ const c=new AbortController(); fetch(`${API_URL}/cloud-accounts`,{signal:c.signal,cache:"no-store"}).then(read).then(d=>setAccounts((d.accounts||[]).filter((a:Account)=>["google_drive","dropbox"].includes(a.provider)))).catch(e=>{if(!c.signal.aborted)setError(e.message)}); return ()=>c.abort(); },[]);
//  useEffect(()=>{ if(!source)return; const c=new AbortController(); setLoading(true); setError(""); fetch(`${API_URL}/cloud-accounts/${encodeURIComponent(source)}/files`,{signal:c.signal,cache:"no-store"}).then(read).then(d=>{if(!d.success)throw new Error(d.message||"File listing failed"); if(!c.signal.aborted)setFiles((d.files||[]).filter((f:FileItem)=>!f.is_folder));}).catch(e=>{if(!c.signal.aborted)setError(e.message)}).finally(()=>{if(!c.signal.aborted)setLoading(false)}); return ()=>c.abort(); },[source]);
//  const ready=!!src&&!!dst&&src.provider!==dst.provider&&selected.length>0&&!loading&&!busy&&results.length===0;
//  async function migrate(){ if(!ready||!src||!dst)return; setBusy(true);setError("");setResults([]); try {const route=src.provider==="google_drive"?"google-to-dropbox":"dropbox-to-google"; const data=await read(await fetch(`${API_URL}/migration/${route}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({source_account_id:source,destination_account_id:destination,file_ids:selected})})); if(!Array.isArray(data.results))throw new Error("Unexpected migration response");setResults(data.results);setReview(false);}catch(e){setError(e instanceof Error?e.message:"Transfer failed; check destination before retrying.");}finally{setBusy(false);}}
//  return (<main className="migration-page">
//  <header className="page-header"><div><h1>🔄 Transfers & Migration</h1><p>Copy files between connected cloud accounts.</p></div><Link href="/dashboard" className="back-btn">← Dashboard</Link></header>
//  <section className="progress-section">{["Configure","Review","Migrate"].map((s,i)=><div key={s} className={`progress-step ${(busy||results.length?2:review?1:0)===i?"active":""}`}><div className="step-number">{i+1}</div><strong>{s}</strong></div>)}</section>
//  <section className="migration-card"><div className="card-heading"><div><h2>Create New Migration</h2><p>Choose accounts and files.</p></div><span className="migration-icon">🚀</span></div>
//  <div className="cloud-flow"><div className="cloud-box"><label htmlFor="source">Source Cloud</label><select id="source" disabled={busy} value={source} onChange={e=>{setSource(e.target.value);setDestination("");setFiles([]);setSelected([]);setResults([]);setReview(false);setLoading(!!e.target.value);setError("");}}><option value="">Select source</option>{accounts.map(a=><option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}</select></div><div className="arrow">→</div><div className="cloud-box"><label htmlFor="destination">Destination Cloud</label><select id="destination" disabled={busy||!src} value={destination} onChange={e=>{setDestination(e.target.value);setReview(false);setResults([]);}}><option value="">Select destination</option>{accounts.filter(a=>a.provider!==src?.provider).map(a=><option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}</select></div></div>
//  <div className="form-group"><h3>Select files ({selected.length})</h3>{loading?<p>Loading files…</p>:<div style={{maxHeight:300,overflowY:"auto"}}>{files.map(f=><label className="checkbox-row" key={f.id}><input type="checkbox" disabled={busy || (f.file_size ?? 0) > 20 * 1024 * 1024} checked={selected.includes(f.id)} onChange={e=>{setSelected(old=>e.target.checked?[...old,f.id]:old.filter(id=>id!==f.id));setReview(false);setResults([]);}}/><span>{f.file_name} {f.file_size!==null?`(${f.file_size} bytes)`:""}</span></label>)}{!files.length&&<p>No selectable files. Choose a source with files.</p>}</div>}</div>
//  <div className="form-group"><label>Migration Type</label><div className="migration-option selected"><div><strong>Copy</strong><span>Original files remain unchanged. Destination: root directory. Maximum 20 MiB per file.</span></div></div></div>
//  {review&&<p>Review: copy {selected.length} file(s) from {src?.account_email} to {dst?.account_email}.</p>}
//  {error&&<p role="alert" style={{color:"#b91c1c"}}>{error}</p>}
//  <div className="action-area"><button className="start-btn" disabled={!ready} onClick={()=>review?void migrate():setReview(true)}>{busy?"Transferring…":review?"Confirm and start migration":"Review migration →"}</button></div>
//  {results.length>0&&<div aria-live="polite"><button type="button" onClick={()=>{setSelected([]);setResults([]);setReview(false);}}>Configure another migration</button><h3>Transfer results: {results.filter(r=>r.status==="success").length}/{results.length} succeeded</h3>{results.map((r,i)=><p key={`${r.file_id}-${i}`}>{r.file_name||files.find(f=>f.id===r.file_id)?.file_name||r.file_id}: {r.status}{r.error?` — ${r.error}`:""} {r.web_url&&<a href={r.web_url} target="_blank" rel="noreferrer">Open</a>}</p>)}</div>}
//  </section>
//       <style jsx>{`

//         .migration-page {
//           min-height: 100vh;
//           background: #f5f8fc;
//           color: #172033;
//           padding: 0 50px 60px;
//           font-family: Arial, sans-serif;
//         }

//         /* HEADER */

//         .page-header {
//           min-height: 90px;
//           margin: 0 -50px;
//           padding: 0 50px;
//           background: white;
//           border-bottom: 1px solid #e1e7ef;

//           display: flex;
//           justify-content: space-between;
//           align-items: center;
//         }

//         .page-header h1 {
//           margin: 0;
//           font-size: 27px;
//         }

//         .page-header p {
//           margin: 6px 0 0;
//           color: #687386;
//           font-size: 14px;
//         }

//         .back-btn {
//           text-decoration: none;
//           border: 1px solid #1769e0;
//           color: #1769e0;
//           padding: 9px 17px;
//           border-radius: 7px;
//           font-size: 14px;
//           font-weight: 600;
//         }

//         .back-btn:hover {
//           background: #1769e0;
//           color: white;
//         }

//         /* PROGRESS */

//         .progress-section {
//           background: white;
//           border: 1px solid #e2e8f0;
//           border-radius: 12px;

//           margin-top: 30px;
//           padding: 20px 25px;

//           display: flex;
//           align-items: center;
//         }

//         .progress-step {
//           display: flex;
//           align-items: center;
//           gap: 10px;
//           min-width: 180px;
//         }

//         .step-number {
//           width: 32px;
//           height: 32px;
//           border-radius: 50%;

//           display: flex;
//           align-items: center;
//           justify-content: center;

//           background: #e8eef7;
//           color: #687386;
//           font-weight: 700;
//           font-size: 13px;
//         }

//         .progress-step.active .step-number {
//           background: #1769e0;
//           color: white;
//         }

//         .progress-step strong {
//           display: block;
//           font-size: 13px;
//         }

//         .progress-step span {
//           display: block;
//           margin-top: 3px;
//           color: #8993a3;
//           font-size: 11px;
//         }

//         .progress-line {
//           height: 1px;
//           background: #dfe5ed;
//           flex: 1;
//           margin: 0 20px;
//         }

//         /* MAIN CARD */

//         .migration-card {
//           background: white;
//           border: 1px solid #e2e8f0;
//           border-radius: 14px;

//           margin-top: 25px;
//           padding: 30px;

//           box-shadow: 0 4px 15px rgba(20, 50, 90, 0.04);
//         }

//         .card-heading {
//           display: flex;
//           justify-content: space-between;
//           align-items: center;

//           padding-bottom: 25px;
//           border-bottom: 1px solid #edf1f5;
//         }

//         .card-heading h2 {
//           margin: 0;
//           font-size: 22px;
//         }

//         .card-heading p {
//           margin: 6px 0 0;
//           color: #687386;
//           font-size: 13px;
//         }

//         .migration-icon {
//           width: 50px;
//           height: 50px;
//           background: #eef5ff;
//           border-radius: 11px;

//           display: flex;
//           align-items: center;
//           justify-content: center;

//           font-size: 25px;
//         }

//         /* CLOUD FLOW */

//         .cloud-flow {
//           display: grid;
//           grid-template-columns: 1fr 60px 1fr;
//           align-items: center;
//           gap: 15px;

//           margin-top: 28px;
//         }

//         .cloud-box {
//           border: 1px solid #dfe5ed;
//           border-radius: 10px;
//           padding: 20px;
//         }

//         .cloud-box label,
//         .form-group > label {
//           display: block;
//           font-size: 13px;
//           font-weight: 700;
//           margin-bottom: 9px;
//         }

//         select {
//           width: 100%;
//           padding: 11px 12px;
//           border: 1px solid #d5dde8;
//           border-radius: 7px;

//           background: white;
//           color: #172033;

//           font-size: 13px;
//           outline: none;
//         }

//         select:focus {
//           border-color: #1769e0;
//         }

//         .cloud-box small {
//           display: block;
//           margin-top: 8px;
//           color: #8993a3;
//           font-size: 11px;
//           line-height: 1.4;
//         }

//         .arrow {
//           width: 45px;
//           height: 45px;

//           border-radius: 50%;
//           background: #eef5ff;
//           color: #1769e0;

//           display: flex;
//           align-items: center;
//           justify-content: center;

//           font-size: 23px;
//           font-weight: 700;
//         }

//         /* FORM */

//         .form-group {
//           margin-top: 25px;
//         }

//         /* MIGRATION TYPE */

//         .migration-options {
//           display: grid;
//           grid-template-columns: 1fr 1fr;
//           gap: 15px;
//         }

//         .migration-option {
//           border: 1px solid #dfe5ed;
//           border-radius: 9px;

//           padding: 17px;

//           display: flex;
//           align-items: flex-start;
//           gap: 12px;

//           cursor: pointer;
//         }

//         .migration-option.selected {
//           border-color: #1769e0;
//           background: #f5f9ff;
//         }

//         .migration-option input {
//           margin-top: 3px;
//         }

//         .migration-option strong {
//           display: block;
//           font-size: 13px;
//         }

//         .migration-option span {
//           display: block;
//           margin-top: 5px;

//           color: #687386;
//           font-size: 11px;
//           line-height: 1.5;
//         }

//         /* OPTIONS */

//         .options-section {
//           margin-top: 28px;
//           border-top: 1px solid #edf1f5;
//           padding-top: 25px;
//         }

//         .options-section h3 {
//           margin: 0 0 15px;
//           font-size: 14px;
//         }

//         .checkbox-row {
//           display: flex;
//           align-items: flex-start;
//           gap: 10px;

//           margin-bottom: 13px;
//           cursor: pointer;
//         }

//         .checkbox-row input {
//           margin-top: 2px;
//         }

//         .checkbox-row strong {
//           display: block;
//           font-size: 12px;
//         }

//         .checkbox-row small {
//           display: block;
//           margin-top: 3px;
//           color: #8993a3;
//           font-size: 11px;
//         }

//         /* ACTION */

//         .action-area {
//           display: flex;
//           justify-content: flex-end;

//           margin-top: 25px;
//           padding-top: 20px;

//           border-top: 1px solid #edf1f5;
//         }

//         .start-btn {
//           border: none;
//           background: #1769e0;
//           color: white;

//           padding: 12px 22px;
//           border-radius: 7px;

//           font-size: 13px;
//           font-weight: 700;

//           cursor: pointer;
//         }

//         .start-btn:hover {
//           background: #0d58c5;
//         }

//         /* INFO */

//         .info-grid {
//           display: grid;
//           grid-template-columns: repeat(3, 1fr);
//           gap: 18px;
//           margin-top: 25px;
//         }

//         .info-card {
//           background: white;
//           border: 1px solid #e2e8f0;
//           border-radius: 11px;

//           padding: 20px;

//           display: flex;
//           gap: 13px;
//         }

//         .info-card > span {
//           font-size: 24px;
//         }

//         .info-card h3 {
//           margin: 0 0 5px;
//           font-size: 13px;
//         }

//         .info-card p {
//           margin: 0;
//           color: #687386;
//           font-size: 11px;
//           line-height: 1.5;
//         }

//         /* RESPONSIVE */

//         @media (max-width: 850px) {

//           .migration-page {
//             padding: 0 20px 40px;
//           }

//           .page-header {
//             margin: 0 -20px;
//             padding: 0 20px;
//           }

//           .progress-section {
//             flex-direction: column;
//             align-items: flex-start;
//             gap: 15px;
//           }

//           .progress-line {
//             width: 1px;
//             height: 15px;
//             margin: 0 0 0 15px;
//           }

//           .cloud-flow {
//             grid-template-columns: 1fr;
//           }

//           .arrow {
//             transform: rotate(90deg);
//             margin: auto;
//           }

//           .migration-options {
//             grid-template-columns: 1fr;
//           }

//           .info-grid {
//             grid-template-columns: 1fr;
//           }

//         }

//       `}</style>

//     </main>
//   );
// }


"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
type Account = { id: string; provider: string; account_email: string };
type FileItem = { id: string; file_name: string; is_folder: boolean; file_size: number | null };
type Result = { file_id: string; status: string; file_name?: string; error?: string; web_url?: string };
const name = (p: string) => p === "dropbox" ? "Dropbox" : "Google Drive";
type ApiResponse = { detail?: unknown; message?: string; success?: boolean; accounts?: Account[]; files?: FileItem[]; results?: Result[] };
async function read(r: Response): Promise<ApiResponse> {
  const data: ApiResponse = await r.json();
  if (!r.ok) throw new Error(typeof data.detail === "string" ? data.detail : `HTTP ${r.status}`);
  return data;
}
export default function MigrationPage() {
 const [accounts,setAccounts] = useState<Account[]>([]);
 const [source,setSource] = useState(""); const [destination,setDestination] = useState("");
 const [files,setFiles] = useState<FileItem[]>([]); const [selected,setSelected] = useState<string[]>([]);
 const [loading,setLoading] = useState(false); const [busy,setBusy] = useState(false);
 const [error,setError] = useState(""); const [results,setResults] = useState<Result[]>([]);
 const [review,setReview] = useState(false);
 const src=accounts.find(a=>a.id===source); const dst=accounts.find(a=>a.id===destination);
 useEffect(()=>{ const c=new AbortController(); fetch(`${API_URL}/cloud-accounts`,{signal:c.signal,cache:"no-store"}).then(read).then(d=>setAccounts((d.accounts||[]).filter((a:Account)=>["google_drive","dropbox"].includes(a.provider)))).catch(e=>{if(!c.signal.aborted)setError(e.message)}); return ()=>c.abort(); },[]);
 useEffect(()=>{ if(!source)return; const c=new AbortController(); setLoading(true); setError(""); fetch(`${API_URL}/cloud-accounts/${encodeURIComponent(source)}/files`,{signal:c.signal,cache:"no-store"}).then(read).then(d=>{if(!d.success)throw new Error(d.message||"File listing failed"); if(!c.signal.aborted)setFiles((d.files||[]).filter((f:FileItem)=>!f.is_folder));}).catch(e=>{if(!c.signal.aborted)setError(e.message)}).finally(()=>{if(!c.signal.aborted)setLoading(false)}); return ()=>c.abort(); },[source]);
 const selectableFiles = files.filter(f => !f.is_folder && (f.file_size ?? 0) <= 20 * 1024 * 1024);
 const allSelected = selectableFiles.length > 0 && selectableFiles.every(f => selected.includes(f.id));
 function updateSelection(ids: string[]) {
   setSelected(ids);
   setReview(false);
   setResults([]);
   setError("");
 }
 const ready=!!src&&!!dst&&src.provider!==dst.provider&&selected.length>0&&!loading&&!busy&&results.length===0;
 async function migrate(){ if(!ready||!src||!dst)return; setBusy(true);setError("");setResults([]); try {const route=src.provider==="google_drive"?"google-to-dropbox":"dropbox-to-google"; const data=await read(await fetch(`${API_URL}/migration/${route}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({source_account_id:source,destination_account_id:destination,file_ids:selected})})); if(!Array.isArray(data.results))throw new Error("Unexpected migration response");setResults(data.results);setReview(false);}catch(e){setError(e instanceof Error?e.message:"Transfer failed; check destination before retrying.");}finally{setBusy(false);}}
 return (<main className="migration-page">
 <header className="page-header"><div><h1>🔄 Transfers & Migration</h1><p>Copy files between connected cloud accounts.</p></div><Link href="/dashboard" className="back-btn">← Dashboard</Link></header>
 <section className="progress-section">{["Configure","Review","Migrate"].map((s,i)=><div key={s} className={`progress-step ${(busy||results.length?2:review?1:0)===i?"active":""}`}><div className="step-number">{i+1}</div><strong>{s}</strong></div>)}</section>
 <section className="migration-card"><div className="card-heading"><div><h2>Create New Migration</h2><p>Choose accounts and files.</p></div><span className="migration-icon">🚀</span></div>
 <div className="cloud-flow"><div className="cloud-box"><label htmlFor="source">Source Cloud</label><select id="source" disabled={busy} value={source} onChange={e=>{setSource(e.target.value);setDestination("");setFiles([]);setSelected([]);setResults([]);setReview(false);setLoading(!!e.target.value);setError("");}}><option value="">Select source</option>{accounts.map(a=><option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}</select></div><div className="arrow">→</div><div className="cloud-box"><label htmlFor="destination">Destination Cloud</label><select id="destination" disabled={busy||!src} value={destination} onChange={e=>{setDestination(e.target.value);setReview(false);setResults([]);}}><option value="">Select destination</option>{accounts.filter(a=>a.provider!==src?.provider).map(a=><option key={a.id} value={a.id}>{name(a.provider)} — {a.account_email}</option>)}</select></div></div>
 <div className="form-group"><h3>Select files ({selected.length}/{selectableFiles.length})</h3>
 <div className="selection-toolbar">
   <button type="button" className="bulk-btn primary" disabled={busy || loading || !selectableFiles.length || allSelected} onClick={()=>updateSelection(selectableFiles.map(f=>f.id))}>Select All Files</button>
   <button type="button" className="bulk-btn" disabled={busy || loading || !selected.length} onClick={()=>updateSelection([])}>Deselect All</button>
   <span>{selected.length} files selected</span>
 </div>
 {!loading && files.length > selectableFiles.length && <p className="selection-note">{files.length - selectableFiles.length} file(s) exceed the 20 MiB limit and cannot be selected.</p>}{loading?<p>Loading files…</p>:<div style={{maxHeight:300,overflowY:"auto"}}>{files.map(f=><label className="checkbox-row" key={f.id}><input type="checkbox" disabled={busy || (f.file_size ?? 0) > 20 * 1024 * 1024} checked={selected.includes(f.id)} onChange={e=>updateSelection(e.target.checked?[...selected,f.id]:selected.filter(id=>id!==f.id))}/><span>{f.file_name} {f.file_size!==null?`(${f.file_size} bytes)`:""}</span></label>)}{!files.length&&<p>No selectable files. Choose a source with files.</p>}</div>}</div>
 <div className="form-group"><label>Migration Type</label><div className="migration-option selected"><div><strong>Copy</strong><span>Original files remain unchanged. Destination: root directory. Maximum 20 MiB per file.</span></div></div></div>
 {review&&<p>Review: copy {selected.length} file(s) from {src?.account_email} to {dst?.account_email}.</p>}
 {error&&<p role="alert" style={{color:"#b91c1c"}}>{error}</p>}
 <div className="action-area"><button className="start-btn" disabled={!ready} onClick={()=>review?void migrate():setReview(true)}>{busy?"Transferring…":review?"Confirm and start migration":"Review migration →"}</button></div>
 {results.length>0&&<div aria-live="polite"><button type="button" onClick={()=>{setSelected([]);setResults([]);setReview(false);}}>Configure another migration</button><h3>Transfer results: {results.filter(r=>r.status==="success").length}/{results.length} succeeded</h3>{results.map((r,i)=><p key={`${r.file_id}-${i}`}>{r.file_name||files.find(f=>f.id===r.file_id)?.file_name||r.file_id}: {r.status}{r.error?` — ${r.error}`:""} {r.web_url&&<a href={r.web_url} target="_blank" rel="noreferrer">Open</a>}</p>)}</div>}
 </section>
      <style jsx>{`

        .migration-page {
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

        /* PROGRESS */

        .progress-section {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;

          margin-top: 30px;
          padding: 20px 25px;

          display: flex;
          align-items: center;
        }

        .progress-step {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 180px;
        }

        .step-number {
          width: 32px;
          height: 32px;
          border-radius: 50%;

          display: flex;
          align-items: center;
          justify-content: center;

          background: #e8eef7;
          color: #687386;
          font-weight: 700;
          font-size: 13px;
        }

        .progress-step.active .step-number {
          background: #1769e0;
          color: white;
        }

        .progress-step strong {
          display: block;
          font-size: 13px;
        }

        .progress-step span {
          display: block;
          margin-top: 3px;
          color: #8993a3;
          font-size: 11px;
        }

        .progress-line {
          height: 1px;
          background: #dfe5ed;
          flex: 1;
          margin: 0 20px;
        }

        /* MAIN CARD */

        .migration-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 14px;

          margin-top: 25px;
          padding: 30px;

          box-shadow: 0 4px 15px rgba(20, 50, 90, 0.04);
        }

        .card-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;

          padding-bottom: 25px;
          border-bottom: 1px solid #edf1f5;
        }

        .card-heading h2 {
          margin: 0;
          font-size: 22px;
        }

        .card-heading p {
          margin: 6px 0 0;
          color: #687386;
          font-size: 13px;
        }

        .migration-icon {
          width: 50px;
          height: 50px;
          background: #eef5ff;
          border-radius: 11px;

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 25px;
        }

        /* CLOUD FLOW */

        .cloud-flow {
          display: grid;
          grid-template-columns: 1fr 60px 1fr;
          align-items: center;
          gap: 15px;

          margin-top: 28px;
        }

        .cloud-box {
          border: 1px solid #dfe5ed;
          border-radius: 10px;
          padding: 20px;
        }

        .cloud-box label,
        .form-group > label {
          display: block;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 9px;
        }

        select {
          width: 100%;
          padding: 11px 12px;
          border: 1px solid #d5dde8;
          border-radius: 7px;

          background: white;
          color: #172033;

          font-size: 13px;
          outline: none;
        }

        select:focus {
          border-color: #1769e0;
        }

        .cloud-box small {
          display: block;
          margin-top: 8px;
          color: #8993a3;
          font-size: 11px;
          line-height: 1.4;
        }

        .arrow {
          width: 45px;
          height: 45px;

          border-radius: 50%;
          background: #eef5ff;
          color: #1769e0;

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 23px;
          font-weight: 700;
        }

        /* FORM */

        .form-group {
          margin-top: 25px;
        }

        .selection-toolbar {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin: 12px 0 16px;
        }
        .bulk-btn {
          padding: 9px 16px;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          background: #f1f5f9;
          color: #334155;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .bulk-btn.primary {
          background: #1769e0;
          color: white;
          border-color: #1769e0;
        }
        .bulk-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .selection-toolbar span, .selection-note {
          color: #687386;
          font-size: 13px;
        }
        .selection-note { margin: 0 0 12px; }

        /* MIGRATION TYPE */

        .migration-options {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }

        .migration-option {
          border: 1px solid #dfe5ed;
          border-radius: 9px;

          padding: 17px;

          display: flex;
          align-items: flex-start;
          gap: 12px;

          cursor: pointer;
        }

        .migration-option.selected {
          border-color: #1769e0;
          background: #f5f9ff;
        }

        .migration-option input {
          margin-top: 3px;
        }

        .migration-option strong {
          display: block;
          font-size: 13px;
        }

        .migration-option span {
          display: block;
          margin-top: 5px;

          color: #687386;
          font-size: 11px;
          line-height: 1.5;
        }

        /* OPTIONS */

        .options-section {
          margin-top: 28px;
          border-top: 1px solid #edf1f5;
          padding-top: 25px;
        }

        .options-section h3 {
          margin: 0 0 15px;
          font-size: 14px;
        }

        .checkbox-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;

          margin-bottom: 13px;
          cursor: pointer;
        }

        .checkbox-row input {
          margin-top: 2px;
        }

        .checkbox-row strong {
          display: block;
          font-size: 12px;
        }

        .checkbox-row small {
          display: block;
          margin-top: 3px;
          color: #8993a3;
          font-size: 11px;
        }

        /* ACTION */

        .action-area {
          display: flex;
          justify-content: flex-end;

          margin-top: 25px;
          padding-top: 20px;

          border-top: 1px solid #edf1f5;
        }

        .start-btn {
          border: none;
          background: #1769e0;
          color: white;

          padding: 12px 22px;
          border-radius: 7px;

          font-size: 13px;
          font-weight: 700;

          cursor: pointer;
        }

        .start-btn:hover {
          background: #0d58c5;
        }

        /* INFO */

        .info-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
          margin-top: 25px;
        }

        .info-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 11px;

          padding: 20px;

          display: flex;
          gap: 13px;
        }

        .info-card > span {
          font-size: 24px;
        }

        .info-card h3 {
          margin: 0 0 5px;
          font-size: 13px;
        }

        .info-card p {
          margin: 0;
          color: #687386;
          font-size: 11px;
          line-height: 1.5;
        }

        /* RESPONSIVE */

        @media (max-width: 850px) {

          .migration-page {
            padding: 0 20px 40px;
          }

          .page-header {
            margin: 0 -20px;
            padding: 0 20px;
          }

          .progress-section {
            flex-direction: column;
            align-items: flex-start;
            gap: 15px;
          }

          .progress-line {
            width: 1px;
            height: 15px;
            margin: 0 0 0 15px;
          }

          .cloud-flow {
            grid-template-columns: 1fr;
          }

          .arrow {
            transform: rotate(90deg);
            margin: auto;
          }

          .migration-options {
            grid-template-columns: 1fr;
          }

          .info-grid {
            grid-template-columns: 1fr;
          }

        }

      `}</style>

    </main>
  );
}