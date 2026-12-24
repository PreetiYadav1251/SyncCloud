"use client";
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import styles from "./page.module.css";
import { useCallback, useEffect, useState } from "react";
const API = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
type Account = { id: string; provider: string; account_email: string; account_name: string | null; is_active: boolean; has_token: boolean; last_file_update: string | null };
type Quota = { used: number; limit: number | null };
const providers = [
  { id: "google_drive", name: "Google Drive", icon: "GD", color: "#18844b", available: true, description: "Google Drive files and folders" },
  { id: "dropbox", name: "Dropbox", icon: "DB", color: "#0061ff", available: true, description: "Dropbox files and folders" },
  { id: "onedrive", name: "OneDrive", icon: "OD", color: "#0078d4", available: false, description: "Microsoft OneDrive storage" },
  { id: "box", name: "Box", icon: "BX", color: "#0057d9", available: false, description: "Box cloud file storage" },
  { id: "sharefile", name: "ShareFile", icon: "SF", color: "#6355a5", available: false, description: "ShareFile cloud file storage" },
];
const nameOf = (p: string) => providers.find(x=>x.id===p)?.name || p;
const size = (n: number) => `${(n / 1024 ** 3).toFixed(2)} GiB`;
async function api(path: string, method = "GET") {
  const url = API + path;
  let response: Response;
  try {
    response = await fetch(url, { method, cache: "no-store" });
  } catch {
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
  const [actionError, setActionError] = useState("");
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
    setBusy(true); setActionError(""); setMessage("");
    try { const result = await api(`/cloud-accounts/${a.id}/${kind}`, "POST"); setMessage(kind === "sync" ? `Synchronized ${result.total_files} entries.` : "Account disconnected locally."); await load(); }
    catch(err) { setActionError(err instanceof Error ? err.message : "Action failed"); }
    finally { setBusy(false); }
  }
  const active = accounts.filter(a=>a.is_active);
  const connected = active.filter(a=>a.has_token && quotas[a.id]);
  const attention = active.length - connected.length;
  const total = connected.reduce((sum,a)=>sum+(quotas[a.id]?.limit ?? 0),0);
  const quotaComplete = active.length === connected.length && connected.every(a=>quotas[a.id]?.limit != null);

  const stats = [
    { label: "Total accounts", value: accounts.length, color: "#1769e0", symbol: "☁" },
    { label: "Connected (verified)", value: connected.length, color: "#18844b", symbol: "✓" },
    { label: "Needs attention", value: attention, color: "#ad6600", symbol: "!" },
    { label: "Total storage", value: quotaComplete ? size(total) : "Unavailable", color: "#6855b9", symbol: "▤" },
  ];

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1>Cloud Accounts</h1>
            <p>Connect and manage your cloud storage accounts.</p>
          </div>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => void load()}
            disabled={loading || busy}
          >
            {loading ? "Refreshing…" : "↻ Refresh accounts"}
          </button>
        </header>

        <section className={styles.banner}>
          <div>
            <h2>Connect your clouds.</h2>
            <p>Link your source and destination accounts to start a migration.</p>
          </div>
          <Link href="/migration" className={styles.bannerButton}>
            New migration →
          </Link>
        </section>

        {error && (
          <div className={styles.errorPanel} role="alert">
            <div>
              <h3>Unable to load cloud accounts</h3>
              <p>{error}</p>
              <p>Check the backend configuration and try again.</p>
            </div>
            <button type="button" className={styles.secondaryButton} onClick={() => void load()} disabled={loading || busy}>
              Retry
            </button>
          </div>
        )}
        {actionError && (
          <div className={styles.errorPanel} role="alert">
            <div><h3>Account action failed</h3><p>{actionError}</p></div>
            <button type="button" className={styles.secondaryButton} onClick={() => setActionError("")}>Dismiss</button>
          </div>
        )}
        {message && (
          <div className={styles.successPanel} role="status">
            <p>{message}</p>
            <button type="button" className={styles.secondaryButton} onClick={() => setMessage("")}>Dismiss</button>
          </div>
        )}

        <section className={styles.summaryGrid} aria-label="Account overview">
          {stats.map((stat) => (
            <article className={styles.statCard} key={stat.label}>
              <span aria-hidden="true" className={styles.statIcon} style={{ color: stat.color }}>
                {stat.symbol}
              </span>
              <div className={styles.statContent}>
                <p>{stat.label}</p>
                <strong>{loading || error ? "—" : stat.value}</strong>
              </div>
            </article>
          ))}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Connect a cloud</h2>
              <p>Choose your cloud storage provider.</p>
            </div>
          </div>
          <div className={styles.providerGrid}>
            {providers.map((provider) => (
              <article className={styles.providerCard} key={provider.id}>
                <div className={styles.providerTop}>
                  <span className={styles.providerIcon} style={{ color: provider.color }} aria-hidden="true">
                    {provider.icon}
                  </span>
                  <span className={provider.available ? styles.badgeConnected : styles.badgeNeutral}>
                    {provider.available ? "Supported" : "Coming soon"}
                  </span>
                </div>
                <h3>{provider.name}</h3>
                <p>{provider.description}</p>
                <button
                  type="button"
                  className={provider.available ? styles.connectButton : styles.pendingButton}
                  disabled={!provider.available || busy}
                  onClick={() => connect(provider.id)}
                >
                  {provider.available ? "Connect account →" : "Not available yet"}
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Connected accounts</h2>
              <p>Manage linked accounts, storage and file synchronization.</p>
            </div>
            <Link href="/dashboard" className={styles.textLink}>Open dashboard →</Link>
          </div>
          <div className={styles.accountPanel} aria-busy={loading || busy}>
            {loading ? (
              <div className={styles.emptyState} role="status">
                <span className={styles.spinner} aria-hidden="true" />
                <h3>Loading accounts…</h3>
                <p>Checking account connections and storage.</p>
              </div>
            ) : error ? (
              <div className={styles.emptyState}>
                <h3>Account information unavailable</h3>
                <p>Saved accounts will appear here when the backend responds.</p>
              </div>
            ) : accounts.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon} aria-hidden="true">☁</span>
                <h3>No cloud accounts connected</h3>
                <p>Choose Google Drive or Dropbox above to link an account.</p>
              </div>
            ) : (
              accounts.map((account) => {
                const provider = providers.find((item) => item.id === account.provider);
                const quota = quotas[account.id];
                const verified = account.is_active && account.has_token && Boolean(quota);
                const status = !account.is_active ? "Disconnected" : verified ? "Connected" : "Needs attention";
                const statusClass = !account.is_active ? styles.badgeNeutral : verified ? styles.badgeConnected : styles.badgeWarning;
                const usedPercent = quota && quota.limit != null && quota.limit > 0
                  ? Math.min(100, Math.max(0, quota.used / quota.limit * 100))
                  : null;
                return (
                  <article className={styles.accountRow} key={account.id}>
                    <div className={styles.accountTop}>
                      <span className={styles.providerIcon} style={{ color: provider?.color || "#64748b" }} aria-hidden="true">
                        {provider?.icon || "CL"}
                      </span>
                      <div className={styles.accountIdentity}>
                        <h3>{account.account_name || account.account_email || nameOf(account.provider)}</h3>
                        <p>{nameOf(account.provider)} · {account.account_email}</p>
                      </div>
                      <span className={statusClass}>{status}</span>
                    </div>

                    <div className={styles.accountDetails}>
                      <div>
                        <p className={styles.detailLabel}>Storage</p>
                        <p>{quota ? `${size(quota.used)} used / ${quota.limit == null ? "Unknown limit" : size(quota.limit)}` : "Unavailable"}</p>
                        {usedPercent !== null && (
                          <div className={styles.progressTrack} role="progressbar" aria-label="Storage used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(usedPercent)}>
                            <div className={styles.progressFill} style={{ width: `${usedPercent}%` }} />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className={styles.detailLabel}>Last saved file update</p>
                        <p>{account.last_file_update ? new Date(account.last_file_update).toLocaleString() : "Not available"}</p>
                      </div>
                    </div>
                    {errors[account.id] && <p className={styles.quotaError}>{errors[account.id]}</p>}

                    <div className={styles.accountActions}>
                      <button type="button" className={styles.primaryButton} disabled={busy || loading || !account.is_active} onClick={() => void action(account, "sync")}>
                        Sync files
                      </button>
                      <button type="button" className={styles.secondaryButton} disabled={busy || loading || !["google_drive", "dropbox"].includes(account.provider)} onClick={() => connect(account.provider)}>
                        Reconnect
                      </button>
                      <button type="button" className={styles.dangerButton} disabled={busy || loading || !account.is_active} onClick={() => void action(account, "disconnect")}>
                        Disconnect
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section className={styles.infoGrid}>
          <article className={styles.infoCard}>
            <h3>OAuth connections</h3>
            <p>Local development only. Disconnect removes saved tokens, not provider authorization. Cloud files are not deleted by disconnecting.</p>
          </article>
          <article className={styles.infoCard}>
            <h3>Ready to migrate?</h3>
            <p>Transfer files between connected Google Drive and Dropbox accounts.</p>
            <Link href="/migration" className={styles.textLink}>Open migration →</Link>
          </article>
        </section>
      </main>
    </div>
  );
}
