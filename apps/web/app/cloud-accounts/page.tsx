"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
const API = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
type Account = { id: string; provider: string; account_email: string; account_name: string | null; is_active: boolean; has_token: boolean; last_file_update: string | null };
type Quota = { used: number; limit: number | null };
const providers = [{id:"google_drive", name:"Google Drive", icon:"🟢"}, {id:"dropbox",name:"Dropbox",icon:"🔷"}, {id:"onedrive",name:"OneDrive",icon:"☁️"}];
const nameOf = (p: string) => providers.find(x=>x.id===p)?.name || p;
const size = (n: number) => `${(n / 1024 ** 3).toFixed(2)} GiB`;
async function api(path: string, method = "GET") {
  const url = API + path;
  let response: Response;
  try {
    response = await fetch(url, { method, cache: "no-store" });
  } catch (err) {
    console.error("SyncCloud API connection failed:", url, err);
    throw new Error(`Cannot reach ${url}. Check that FastAPI is running on port 8000 and CORS allows this frontend.`);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof data?.detail === "string" ? data.detail : `HTTP ${response.status} from ${path}`);
  }
  if (data === null) throw new Error(`Invalid JSON response from ${path}`);
  return data;
}
export default function CloudAccountsPage() {
  const [accounts,setAccounts] = useState<Account[]>([]);
  const [quotas,setQuotas] = useState<Record<string,Quota>>({});
  const [errors,setErrors] = useState<Record<string,string>>({});
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await api("/cloud-accounts/manage");
      if (!Array.isArray(data.accounts)) throw new Error("Invalid accounts response from backend.");
      const rows: Account[] = data.accounts;
      setAccounts(rows);
      const q: Record<string,Quota> = {}; const e: Record<string,string> = {};
      await Promise.all(rows.filter(a=>a.is_active && a.has_token).map(async a=>{
        try { q[a.id] = await api(`/cloud-accounts/${a.id}/quota`); }
        catch(err) { e[a.id] = err instanceof Error ? err.message : "Quota unavailable"; }
      }));
      setQuotas(q); setErrors(e);
    } catch(err) { setError(err instanceof Error ? err.message : "Unable to load accounts"); }
    finally { setLoading(false); }
  }, []);
  useEffect(()=>{ void load(); },[load]);
  function connect(provider: string) {
    if(provider === "google_drive" || provider === "dropbox") window.location.href = `${API}/auth/${provider === "google_drive" ? "google" : "dropbox"}/login?return_to_app=true`;
  }
  async function action(a: Account, kind: "sync" | "disconnect") {
    if(kind === "disconnect" && !window.confirm(`Disconnect ${a.account_email} from SyncCloud? Cloud files will not be deleted.`)) return;
    setBusy(true); setError(""); setMessage("");
    try { const result = await api(`/cloud-accounts/${a.id}/${kind}`, "POST"); setMessage(kind === "sync" ? `Synchronized ${result.total_files} entries.` : "Account disconnected locally."); await load(); }
    catch(err) { setError(err instanceof Error ? err.message : "Action failed"); }
    finally { setBusy(false); }
  }
  const active = accounts.filter(a=>a.is_active);
  const connected = active.filter(a=>a.has_token && quotas[a.id]);
  const attention = active.length - connected.length;
  const total = connected.reduce((sum,a)=>sum+(quotas[a.id]?.limit ?? 0),0);
  const quotaComplete = active.length === connected.length && connected.every(a=>quotas[a.id]?.limit != null);
  return <main className="cloud-page">
    <header className="page-header"><div><h1>☁️ Cloud Accounts</h1><p>Connect and manage your cloud storage accounts.</p></div><Link href="/dashboard" className="back-btn">← Dashboard</Link></header>
    {error && <p role="alert" style={{color:"#b91c1c"}}>{error}</p>}
    {message && <p role="status" style={{color:"#166534"}}>{message}</p>}
    <section className="summary-grid">
      {[{label:"Total Accounts",value:accounts.length,icon:"☁️"},{label:"Connected (verified)",value:connected.length,icon:"🟢"},{label:"Needs Attention",value:attention,icon:"⚠️"},{label:"Total Storage",value:quotaComplete?size(total):"Unavailable",icon:"💾"}].map(x=><div className="summary-card" key={x.label}><span className="summary-icon">{x.icon}</span><div><p>{x.label}</p><h2>{loading || error ? "—" : x.value}</h2></div></div>)}
    </section>
    <section className="connect-section"><div className="section-title"><h2>Connect a Cloud</h2><p>Select a cloud provider to connect with SyncCloud.</p></div><div className="provider-grid">
      {providers.map(p=><div className="provider-card" key={p.id}><div className="provider-icon">{p.icon}</div><div className="provider-info"><h3>{p.name}</h3><p>{p.id === "onedrive" ? "Future integration" : "Cloud storage"}</p></div><button className="connect-btn" disabled={p.id === "onedrive" || busy} onClick={()=>connect(p.id)}>{p.id === "onedrive" ? "Coming soon" : "Connect"}</button></div>)}
    </div></section>
    <section className="accounts-section"><div className="section-title"><h2>Connected Accounts</h2><p>Manage your saved cloud accounts.</p></div><button className="connect-btn" disabled={loading || busy} onClick={()=>void load()}>Refresh accounts</button>
    {loading && <p>Loading accounts and checking storage…</p>}
    {!loading && !error && accounts.length===0 && <div className="empty-state"><div className="empty-icon">☁️</div><h3>No Cloud Accounts Connected</h3><p>Choose Google Drive or Dropbox above.</p></div>}
    {accounts.map(a=><div className="provider-card" key={a.id} style={{marginTop:12,flexWrap:"wrap"}}><div className="provider-icon">{providers.find(p=>p.id===a.provider)?.icon || "☁️"}</div><div className="provider-info" style={{minWidth:200,overflowWrap:"anywhere"}}><h3>{nameOf(a.provider)} — {a.account_name || a.account_email}</h3><p>{a.account_email}</p><p>{!a.is_active ? "Disconnected" : quotas[a.id] ? "Connected" : loading ? "Checking…" : "Needs attention"}</p><p>Storage: {quotas[a.id] ? `${size(quotas[a.id]!.used)} used / ${quotas[a.id]!.limit == null ? "Unknown limit" : size(quotas[a.id]!.limit!)}` : "Unavailable"}</p><p>Last saved file update: {a.last_file_update ? new Date(a.last_file_update).toLocaleString() : "Not available"}</p>{errors[a.id] && <p style={{color:"#b91c1c"}}>{errors[a.id]}</p>}</div><button className="connect-btn" disabled={busy || loading || !a.is_active} onClick={()=>void action(a,"sync")}>Sync files</button><button className="connect-btn" disabled={busy || loading || !["google_drive","dropbox"].includes(a.provider)} onClick={()=>connect(a.provider)}>Reconnect</button><button className="connect-btn" disabled={busy || loading || !a.is_active} style={{background:"#b91c1c"}} onClick={()=>void action(a,"disconnect")}>Disconnect</button></div>)}
    </section><section className="info-section"><div className="info-card"><span>🔐</span><div><h3>OAuth Connections</h3><p>Local development only. Disconnect removes saved tokens, not provider authorization.</p></div></div><div className="info-card"><span>🔄</span><div><h3>Easy Migration</h3><p>Transfer files between connected providers.</p><Link href="/migration">Open Migration →</Link></div></div></section>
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

        button:disabled { opacity: 0.5; cursor: not-allowed; }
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

    </main>;
}