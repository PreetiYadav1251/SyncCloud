"use client";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
type Job = {id:string; source_provider:string; destination_provider:string; source_email:string; destination_email:string; status:string; total_files:number; successful_files:number; failed_files:number; total_bytes:number; started_at:string; completed_at:string|null; error_message:string|null};
type Item = {item_index:number; source_file_id:string; file_name:string|null; status:string; transferred_bytes:number; error_message:string|null};
const provider = (s:string) => s === "google_drive" ? "Google Drive" : s === "dropbox" ? "Dropbox" : s;
const label = (s:string) => (({completed:"Completed",partial:"Partial success",failed:"Failed",running:"Running / unconfirmed",interrupted:"Interrupted"} as Record<string,string>)[s] || s);
async function get<T>(path:string):Promise<T> { const r=await fetch(API+path,{cache:"no-store"}); if(!r.ok) throw new Error(`Request failed (${r.status})`); return r.json(); }
export default function MigrationHistoryPage(){
 const [jobs,setJobs]=useState<Job[]>([]), [loading,setLoading]=useState(true), [error,setError]=useState(""), [search,setSearch]=useState(""), [filter,setFilter]=useState("all");
 const [detail,setDetail]=useState<{migration:Job;items:Item[]}|null>(null), [detailError,setDetailError]=useState("");
 const refresh=useCallback(async()=>{setLoading(true);setError("");try{setJobs((await get<{migrations:Job[]}>("/migration-history")).migrations);}catch(e){setError(e instanceof Error?e.message:"Unable to load history");}finally{setLoading(false);}},[]);
 useEffect(()=>{void refresh();},[refresh]);
 async function open(id:string){setDetail(null);setDetailError("");try{setDetail(await get<{migration:Job;items:Item[]}>(`/migration-history/${id}`));}catch(e){setDetailError(e instanceof Error?e.message:"Unable to load details");}}
 const visible=jobs.filter(j=>(filter==="all"||j.status===filter)&&[j.id,provider(j.source_provider),provider(j.destination_provider),j.source_email,j.destination_email].join(" ").toLowerCase().includes(search.toLowerCase()));
 return <main className="history-page">
 <header className="page-header"><div><h1>📋 Migration History</h1><p>Track and review your previous cloud migration activities.</p></div><Link href="/dashboard" className="back-btn">← Dashboard</Link></header>
 <section className="summary-grid">{[{name:"Total Migrations",icon:"🔄",count:jobs.length},{name:"Completed",icon:"✅",count:jobs.filter(j=>j.status==="completed").length},{name:"Partial success",icon:"⚠️",count:jobs.filter(j=>j.status==="partial").length},{name:"Failed",icon:"❌",count:jobs.filter(j=>j.status==="failed").length},{name:"Running / interrupted",icon:"⏳",count:jobs.filter(j=>["running","interrupted"].includes(j.status)).length}].map(c=><div className="summary-card" key={c.name}><span className="summary-icon">{c.icon}</span><div><p>{c.name}</p><h2>{c.count}</h2></div></div>)}</section>
 <section className="toolbar"><div><h2>All Migrations</h2><p>Saved migration records from PostgreSQL.</p></div><Link href="/migration" className="new-migration-btn">+ New Migration</Link></section>
 <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:20}}><input aria-label="Search migrations" placeholder="Search account, provider or ID" value={search} onChange={e=>setSearch(e.target.value)} style={{padding:10,minWidth:240}}/><select aria-label="Filter status" value={filter} onChange={e=>setFilter(e.target.value)}>{["all","completed","partial","failed","running","interrupted"].map(s=><option key={s} value={s}>{s==="all"?"All statuses":label(s)}</option>)}</select><button className="back-btn" onClick={()=>void refresh()} disabled={loading}>Refresh</button></div>
 {error&&<p role="alert">{error}</p>}{loading&&<p>Loading history…</p>}
 <section className="table-card"><div className="table-wrapper"><table><thead><tr>{["Migration ID","Source","Destination","Files copied","Transferred","Status","Date","Details"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{visible.map(j=><tr key={j.id}><td><strong title={j.id}>{j.id.slice(0,8)}</strong></td><td>{provider(j.source_provider)}<br/>{j.source_email}</td><td>{provider(j.destination_provider)}<br/>{j.destination_email}</td><td>{j.successful_files}/{j.total_files}</td><td>{(j.total_bytes/1048576).toFixed(2)} MiB</td><td><span className={`status ${j.status==="completed"?"completed":j.status==="failed"?"failed":"in-progress"}`}>{label(j.status)}</span></td><td>{new Date(j.started_at).toLocaleString()}</td><td><button className="back-btn" onClick={()=>void open(j.id)}>View</button></td></tr>)}{!loading&&!error&&!visible.length&&<tr><td colSpan={8}>No matching migration records. New transfers will appear here.</td></tr>}</tbody></table></div></section>
 {detailError&&<p role="alert">{detailError}</p>}{detail&&<section className="table-card" style={{padding:20}}><button className="back-btn" onClick={()=>setDetail(null)}>Close</button><h2>Migration details</h2><p>{detail.migration.id}</p><p>{label(detail.migration.status)} · {detail.migration.completed_at?`${Math.max(0,(Date.parse(detail.migration.completed_at)-Date.parse(detail.migration.started_at))/1000).toFixed(1)} seconds`:"Completion not confirmed"}</p>{detail.migration.error_message&&<p>{detail.migration.error_message}</p>}<div className="table-wrapper"><table><thead><tr><th>File</th><th>Status</th><th>Bytes copied</th><th>Error</th></tr></thead><tbody>{detail.items.map(i=><tr key={i.item_index}><td>{i.file_name||i.source_file_id}</td><td>{i.status}</td><td>{i.transferred_bytes}</td><td>{i.error_message||"—"}</td></tr>)}</tbody></table></div></section>}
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
  //);
}