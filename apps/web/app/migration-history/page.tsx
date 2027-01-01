"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import DuplicateDecisionDialog from "../migration/DuplicateDecisionDialog";
import Sidebar from "../components/Sidebar";
import CloudProviderLabel from "../components/CloudProviderLabel";
import styles from "./page.module.css";
import { authenticatedFetch } from "../../lib/api";

const API = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");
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
  completed_at: string | null;
  error_message: string | null;
};
type Item = {
  item_index: number;
  source_file_id: string;
  file_name: string | null;
  status: string;
  transferred_bytes: number;
  error_message: string | null;
};
type MetricKey = "total_files" | "successful_files" | "failed_files" | "total_bytes";
type DetailMigration = Omit<Job, MetricKey> & Partial<Pick<Job, MetricKey>>;
type Detail = { migration: DetailMigration; items: Item[] };
type Metrics = { total: number | null; successful: number | null; failed: number | null; bytes: number | null; fromHistory: boolean };

const provider = (s: string) => s === "google_drive" ? "Google Drive" : s === "dropbox" ? "Dropbox" : s;
const label = (s: string) => (({
  completed: "Completed", partial: "Partial success", failed: "Failed",
  running: "Running / unconfirmed", pending: "Pending", paused: "Paused", skipped: "Skipped", cancelled: "Cancelled", transferring: "Transferring", interrupted: "Interrupted", success: "Success",
} as Record<string, string>)[s] || s);
const statusOptions = ["all", "completed", "partial", "failed", "running", "interrupted"];
function knownNumber(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}
const mib = (value: unknown) => {
  const n = knownNumber(value);
  return n === null ? "Unavailable" : (n / 1048576).toFixed(2) + " MiB";
};
const displayNumber = (value: unknown) => knownNumber(value)?.toLocaleString() ?? "—";
const date = (s: string | null) => s && Number.isFinite(Date.parse(s)) ? new Date(s).toLocaleString() : "Not available";
const errorText = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";

function badgeClass(status: string) {
  if (status === "completed" || status === "success") return styles.successBadge;
  if (status === "failed") return styles.failedBadge;
  if (status === "partial" || status === "interrupted") return styles.warningBadge;
  return styles.neutralBadge;
}

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const r = await authenticatedFetch(path, { cache: "no-store", signal });
  if (!r.ok) throw new Error(`Request failed (${r.status})`);
  return r.json();
}

function duration(job: Pick<Job, "started_at" | "completed_at">) {
  if (!job.completed_at) return "Completion not confirmed";
  const seconds = (Date.parse(job.completed_at) - Date.parse(job.started_at)) / 1000;
  return Number.isFinite(seconds) && seconds >= 0 ? seconds.toFixed(1) + " seconds" : "Unavailable";
}

// The detail endpoint may omit aggregate fields present in the history list.
function getMetrics(migration: DetailMigration, history: Job | undefined): Metrics {
  const matching = history?.id === migration.id && history.status === migration.status ? history : undefined;
  let fromHistory = false;
  function metric(key: MetricKey) {
    const direct = knownNumber(migration[key]);
    if (direct !== null) return direct;
    const fallback = knownNumber(matching?.[key]);
    if (fallback !== null) fromHistory = true;
    return fallback;
  }
  const total = metric("total_files");
  const successful = metric("successful_files");
  const failed = metric("failed_files");
  const bytes = metric("total_bytes");
  return { total, successful, failed, bytes, fromHistory };
}

// Quote CSV fields and neutralize spreadsheet formulas in untrusted text.
function csvCell(value: string | number | null | undefined): string {
  let text = value == null ? "" : String(value);
  if (typeof value === "string" && (/^[\s\u0000-\u001f]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text))) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function buildReport(detail: Detail, metrics: Metrics): string {
  const job = detail.migration;
  const rows: (string | number | null | undefined)[][] = [
    ["Section", "Field / file", "Value / status", "Bytes copied", "Source file ID", "Error"],
  ];
  function add(field: string, value: string | number | null | undefined) {
    rows.push(["Summary", field, value ?? "Unavailable", "", "", ""]);
  }
  add("Migration ID", job.id);
  add("Status", label(job.status));
  add("Source provider", provider(job.source_provider));
  add("Source account", job.source_email);
  add("Destination provider", provider(job.destination_provider));
  add("Destination account", job.destination_email);
  add("Started at (API timestamp)", job.started_at);
  add("Completed at (API timestamp)", job.completed_at);
  add("Duration", duration(job));
  add("Total files", metrics.total);
  add("Successful files", metrics.successful);
  add("Failed files", metrics.failed);
  add("Total bytes transferred", metrics.bytes);
  add("Total transferred (MiB)", metrics.bytes === null ? null : (metrics.bytes / 1048576).toFixed(2));
  add("Migration error", job.error_message || "None recorded");
  add("Summary source", metrics.fromHistory ? "Details plus matching saved history record" : "Migration details");
  add("File results returned", detail.items.length);
  detail.items.forEach(item => {
    rows.push(["File", item.file_name || item.source_file_id, label(item.status), knownNumber(item.transferred_bytes), item.source_file_id, item.error_message || ""]);
  });
  return "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

function downloadReport(detail: Detail, metrics: Metrics) {
  const blob = new Blob([buildReport(detail, metrics)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "SyncCloud-Migration-" + detail.migration.id.replace(/[^a-zA-Z0-9_-]/g, "_") + ".csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}


type PersistentJob = {
  id: string; status: string; source_provider?: string; destination_provider?: string;
  total_files: number; transferred_files: number; skipped_files: number;
  failed_files: number; total_bytes: number; transferred_bytes: number;
  created_at: string; started_at: string | null; completed_at: string | null;
  pause_reason?: string | null; error_message?: string | null;
};
type PersistentItem = { id: string; file_name: string; status: string; transferred_bytes: number; error_message?: string | null };
type PersistentLog = { id: string; level: string; message: string; created_at: string };

function PersistentJobs() {
  const [resolveJob, setResolveJob] = useState("");
  const [jobs, setJobs] = useState<PersistentJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("");
  const [items, setItems] = useState<PersistentItem[]>([]);
  const [logs, setLogs] = useState<PersistentLog[]>([]);
  const [detailError, setDetailError] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const c = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const data = await get<{jobs: PersistentJob[]}>("/api/transfers", c.signal);
        if (!Array.isArray(data.jobs)) throw new Error("Invalid transfer jobs response");
        if (!c.signal.aborted) { setJobs(data.jobs); setError(""); }
      } catch (e) { if (!c.signal.aborted) setError(errorText(e)); }
      finally {
        if (!c.signal.aborted) { setLoading(false); timer = setTimeout(poll, 5000); }
      }
    }
    void poll();
    return () => { c.abort(); clearTimeout(timer); };
  }, [refresh]);

  useEffect(() => {
    if (!selected) return;
    const c = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const path = `/api/transfers/${encodeURIComponent(selected)}`;
    async function poll() {
      try {
        const [a, b] = await Promise.all([
          get<{items: PersistentItem[]}>(`${path}/items?limit=200`, c.signal),
          get<{logs: PersistentLog[]}>(`${path}/logs?limit=200`, c.signal),
        ]);
        if (!Array.isArray(a.items) || !Array.isArray(b.logs)) throw new Error("Invalid transfer details response");
        if (!c.signal.aborted) { setItems(a.items); setLogs(b.logs); setDetailError(""); }
      } catch (e) { if (!c.signal.aborted) setDetailError(errorText(e)); }
      finally { if (!c.signal.aborted) { setDetailLoading(false); timer = setTimeout(poll, 5000); } }
    }
    void poll();
    return () => { c.abort(); clearTimeout(timer); };
  }, [selected, refresh]);

  const visible = jobs.filter(j => (filter === "all" || j.status === filter) &&
    [j.id, j.source_provider, j.destination_provider].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const active = jobs.find(j => j.id === selected);
  function openJob(id: string) {
    setItems([]); setLogs([]); setDetailError(""); setDetailLoading(true); setSelected(id);
  }
  return <>
    {resolveJob && <DuplicateDecisionDialog key={resolveJob} jobId={resolveJob} onClose={() => setResolveJob("")} onDecisionSaved={() => setRefresh(n => n + 1)} />}
    <section className={styles.card}>
      <div className={styles.sectionHeader}>
        <div><h2>Persistent transfer jobs</h2><p>Saved background jobs · refreshes every 5 seconds</p></div>
        <button type="button" className={styles.secondary} onClick={() => setRefresh(n => n + 1)}>↻ Refresh jobs</button>
      </div>
      {error && <p role="alert" className={styles.errorText}>Unable to refresh jobs: {error}. Displayed records may be outdated.</p>}
      <div className={styles.resultGrid}>
        {[["Total", jobs.length], ["Pending", jobs.filter(j => j.status === "pending").length], ["Running", jobs.filter(j => j.status === "running").length], ["Paused", jobs.filter(j => j.status === "paused").length], ["Completed", jobs.filter(j => j.status === "completed").length], ["Failed", jobs.filter(j => j.status === "failed").length]].map(([name, count]) => <div key={name}><span>{name}</span><strong>{loading || error ? "—" : count}</strong></div>)}
      </div>
      <div className={styles.filters}>
        <input type="search" aria-label="Search persistent jobs" placeholder="Search job ID or provider…" value={search} onChange={e => setSearch(e.target.value)} />
        <select aria-label="Filter persistent jobs" value={filter} onChange={e => setFilter(e.target.value)}>{["all", "pending", "running", "paused", "completed", "failed", "cancelled"].map(s => <option key={s} value={s}>{s === "all" ? "All statuses" : label(s)}</option>)}</select>
      </div>
      {loading ? <p role="status">Loading persistent jobs…</p> : !visible.length ? <p>{error ? "Jobs unavailable." : "No matching persistent jobs."}</p> : <div className={styles.tableWrapper} tabIndex={0} role="region" aria-label="Persistent jobs"><table className={styles.table}>
        <thead><tr>{["Job ID", "Source", "Destination", "Status", "Copied", "Skipped", "Failed", "Transferred", "Created", "Details"].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{visible.map(j => <tr key={j.id}>
          <td title={j.id}>{j.id.slice(0,8)}</td>
          <td>{j.source_provider ? <CloudProviderLabel provider={j.source_provider}>{provider(j.source_provider)}</CloudProviderLabel> : "—"}</td>
          <td>{j.destination_provider ? <CloudProviderLabel provider={j.destination_provider}>{provider(j.destination_provider)}</CloudProviderLabel> : "—"}</td>
          <td><span className={badgeClass(j.status)}>{label(j.status)}</span>{j.pause_reason === "duplicate_decision" && <p className={styles.subtext}>Waiting for duplicate decision</p>}</td>
          <td>{displayNumber(j.transferred_files)} / {displayNumber(j.total_files)}</td><td>{displayNumber(j.skipped_files)}</td><td>{displayNumber(j.failed_files)}</td>
          <td>{mib(j.transferred_bytes)} / {mib(j.total_bytes)}</td><td>{date(j.created_at)}</td>
          <td>{j.status === "paused" && j.pause_reason === "duplicate_decision" && <button type="button" className={styles.primary} onClick={() => setResolveJob(j.id)}>Resolve duplicate</button>} <button type="button" className={styles.secondary} aria-expanded={selected === j.id} onClick={() => selected === j.id ? setSelected("") : openJob(j.id)}> {selected === j.id ? "Close" : "View →"}</button></td>
        </tr>)}</tbody></table></div>}
    </section>
    {selected && <section className={styles.card} aria-label="Persistent job details">
      <div className={styles.sectionHeader}><div><h2>Persistent job details</h2><p className={styles.fullId}>{selected}</p></div><button type="button" className={styles.secondary} onClick={() => setSelected("")}>Close ×</button></div>
      {active && <><p>Status: {label(active.status)} · Completed: {date(active.completed_at)}</p>{active.error_message && <p role="alert">{active.error_message}</p>}</>}
      {active?.status === "paused" && active.pause_reason === "duplicate_decision" && <button type="button" className={styles.primary} onClick={() => setResolveJob(active.id)}>Resolve duplicate</button>}
      {detailError && <p role="alert">{detailError}</p>}
      {detailLoading ? <p role="status">Loading details…</p> : <>
        <h3 className={styles.fileHeading}>File results (up to 200)</h3>
        <div className={styles.tableWrapper}><table className={styles.table}><thead><tr><th>File</th><th>Status</th><th>Bytes copied</th><th>Error</th></tr></thead><tbody>{items.map(i => <tr key={i.id}><td>{i.file_name}</td><td>{label(i.status)}</td><td>{displayNumber(i.transferred_bytes)}</td><td>{i.error_message || "—"}</td></tr>)}</tbody></table></div>
        <h3 className={styles.fileHeading}>Transfer logs (up to 200)</h3>
        <div className={styles.tableWrapper}><table className={styles.table}><thead><tr><th>Time</th><th>Level</th><th>Message</th></tr></thead><tbody>{logs.map((l,i) => <tr key={l.id || i}><td>{date(l.created_at)}</td><td>{l.level}</td><td>{l.message}</td></tr>)}</tbody></table></div>
      </>}
    </section>}
  </>;
}

export default function MigrationHistoryPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [detailId, setDetailId] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailRefresh, setDetailRefresh] = useState(0);
  const detailPanel = useRef<HTMLElement>(null);

  useEffect(() => {
    const c = new AbortController();
    get<{ migrations: Job[] }>("/migration-history", c.signal)
      .then(data => {
        if (!Array.isArray(data.migrations)) throw new Error("Invalid migration history response");
        if (!c.signal.aborted) setJobs(data.migrations);
      })
      .catch(e => { if (!c.signal.aborted) setError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [refresh]);

  useEffect(() => {
    if (!detailId) return;
    const c = new AbortController();
    get<Detail>(`/migration-history/${encodeURIComponent(detailId)}`, c.signal)
      .then(data => {
        if (!data.migration || !Array.isArray(data.items)) throw new Error("Invalid migration details response");
        if (!c.signal.aborted) setDetail(data);
      })
      .catch(e => { if (!c.signal.aborted) setDetailError(errorText(e)); })
      .finally(() => { if (!c.signal.aborted) setDetailLoading(false); });
    return () => c.abort();
  }, [detailId, detailRefresh]);

  useEffect(() => {
    if (detailId) detailPanel.current?.scrollIntoView({ block: "start" });
  }, [detailId]);

  function closeDetail() {
    setDetailId("");
    setDetail(null);
    setDetailError("");
    setDetailLoading(false);
  }

  function refreshHistory() {
    closeDetail();
    setLoading(true);
    setError("");
    setRefresh(n => n + 1);
  }

  function open(id: string) {
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    setDetailId(id);
    setDetailRefresh(n => n + 1);
  }

  const visible = jobs.filter(j =>
    (filter === "all" || j.status === filter) &&
    [j.id, provider(j.source_provider), provider(j.destination_provider), j.source_email, j.destination_email]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase())
  );

  const metrics = detail ? getMetrics(detail.migration, jobs.find(j => j.id === detail.migration.id)) : null;

  const stats = [
    { name: "Total migrations", count: jobs.length, icon: "⇄", color: "#1769e0" },
    { name: "Completed", count: jobs.filter(j => j.status === "completed").length, icon: "✓", color: "#18844b" },
    { name: "Partial success", count: jobs.filter(j => j.status === "partial").length, icon: "!", color: "#ad6600" },
    { name: "Failed", count: jobs.filter(j => j.status === "failed").length, icon: "×", color: "#b91c1c" },
    { name: "Running / interrupted", count: jobs.filter(j => ["running", "interrupted"].includes(j.status)).length, icon: "◷", color: "#6855b9" },
  ];

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main}>
        <header className={styles.header}>
          <div><h1>Migration History</h1><p>Track and review your previous cloud migrations.</p></div>
          <button type="button" className={styles.secondary} disabled={loading} onClick={refreshHistory}>
            {loading ? "Refreshing…" : "↻ Refresh history"}
          </button>
        </header>

        <section className={styles.banner}>
          <div><h2>Your migration activity.</h2><p>View saved transfers, check their status and review individual file results.</p></div>
          <Link href="/migration" className={styles.bannerButton}>New migration →</Link>
        </section>

        <PersistentJobs />

        {error && (
          <div className={styles.error} role="alert">
            <div><h3>Unable to load migration history</h3><p>{error}. Check the FastAPI backend at {API}.</p></div>
            <button type="button" className={styles.secondary} disabled={loading} onClick={refreshHistory}>Retry</button>
          </div>
        )}

        <section className={styles.statsGrid} aria-label="Migration overview">
          {stats.map(stat => (
            <article className={styles.statCard} key={stat.name}>
              <span aria-hidden="true" className={styles.statIcon} style={{ color: stat.color }}>{stat.icon}</span>
              <div className={styles.statText}><p>{stat.name}</p><strong>{loading || error ? "—" : stat.count}</strong></div>
            </article>
          ))}
        </section>

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <div><h2>All migrations</h2><p>Saved migration records and transfer outcomes.</p></div>
            <span className={styles.count}>{loading || error ? "—" : `${visible.length} of ${jobs.length} records`}</span>
          </div>
          <div className={styles.filters}>
            <input type="search" aria-label="Search migrations" placeholder="Search account, provider or ID…" value={search} onChange={e => setSearch(e.target.value)} />
            <select aria-label="Filter status" value={filter} onChange={e => setFilter(e.target.value)}>
              {statusOptions.map(s => <option key={s} value={s}>{s === "all" ? "All statuses" : label(s)}</option>)}
            </select>
            {(search || filter !== "all") && <button type="button" className={styles.secondary} onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</button>}
          </div>

          {loading ? (
            <div className={styles.empty} role="status"><span className={styles.spinner} aria-hidden="true" /><h3>Loading migration history…</h3></div>
          ) : error ? (
            <div className={styles.empty}><h3>Migration history unavailable</h3><p>Your saved records will appear here when the backend responds.</p></div>
          ) : !visible.length ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">◷</span>
              <h3>{jobs.length ? "No matching migrations" : "No migrations yet"}</h3>
              <p>{jobs.length ? "Try changing your search or status filter." : "Your completed and attempted transfers will appear here."}</p>
              {!jobs.length && <Link href="/migration" className={styles.primary}>Start a migration →</Link>}
            </div>
          ) : (
            <div className={styles.tableWrapper} tabIndex={0} role="region" aria-label="Migration records">
              <table className={styles.table}>
                <thead><tr>{["Migration ID", "Source", "Destination", "Files copied", "Transferred", "Status", "Started", "Details"].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
                <tbody>
                  {visible.map(j => (
                    <tr key={j.id}>
                      <td><strong title={j.id} className={styles.idText}>{j.id.slice(0, 8)}</strong></td>
                      <td><strong><CloudProviderLabel provider={j.source_provider}>{provider(j.source_provider)}</CloudProviderLabel></strong><span className={styles.subtext}>{j.source_email}</span></td>
                      <td><strong><CloudProviderLabel provider={j.destination_provider}>{provider(j.destination_provider)}</CloudProviderLabel></strong><span className={styles.subtext}>{j.destination_email}</span></td>
                      <td>{displayNumber(j.successful_files)} / {displayNumber(j.total_files)}</td>
                      <td>{mib(j.total_bytes)}</td>
                      <td><span className={badgeClass(j.status)}>{label(j.status)}</span></td>
                      <td>{date(j.started_at)}</td>
                      <td><button className={styles.secondary} type="button" onClick={() => open(j.id)} aria-expanded={detailId === j.id}>View →</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {detailId && (
          <section className={styles.card} ref={detailPanel} aria-label="Migration details" aria-busy={detailLoading}>
            <div className={styles.sectionHeader}>
              <div><h2>Migration details</h2><p className={styles.fullId}>{detailId}</p></div>
              <div className={styles.detailActions}>
                {detail && metrics && !detailLoading && !detailError && (
                  <button type="button" className={styles.primary} onClick={() => downloadReport(detail, metrics)}>↓ Download CSV report</button>
                )}
                <button type="button" className={styles.secondary} onClick={closeDetail}>Close ×</button>
              </div>
            </div>
            {detailLoading ? (
              <div className={styles.empty} role="status"><span className={styles.spinner} aria-hidden="true" /><h3>Loading transfer details…</h3></div>
            ) : detailError ? (
              <div className={styles.error} role="alert"><div><h3>Unable to load details</h3><p>{detailError}</p></div><button type="button" className={styles.secondary} onClick={() => open(detailId)}>Retry</button></div>
            ) : detail && metrics ? (
              <>
                <div className={styles.detailMeta}>
                  <div><span>Status</span><strong className={badgeClass(detail.migration.status)}>{label(detail.migration.status)}</strong></div>
                  <div><span>Source</span><strong><CloudProviderLabel provider={detail.migration.source_provider}>{provider(detail.migration.source_provider)}</CloudProviderLabel></strong><small>{detail.migration.source_email}</small></div>
                  <div><span>Destination</span><strong><CloudProviderLabel provider={detail.migration.destination_provider}>{provider(detail.migration.destination_provider)}</CloudProviderLabel></strong><small>{detail.migration.destination_email}</small></div>
                  <div><span>Started</span><strong>{date(detail.migration.started_at)}</strong></div>
                  <div><span>Completed at</span><strong>{date(detail.migration.completed_at)}</strong></div>
                  <div><span>Duration</span><strong>{duration(detail.migration)}</strong></div>
                </div>
                <div className={styles.resultGrid}>
                  <div><span>Total files</span><strong>{displayNumber(metrics.total)}</strong></div>
                  <div><span>Successful</span><strong>{displayNumber(metrics.successful)}</strong></div>
                  <div><span>Failed</span><strong>{displayNumber(metrics.failed)}</strong></div>
                  <div><span>Transferred</span><strong>{mib(metrics.bytes)}</strong></div>
                </div>
                {metrics.fromHistory && <p className={styles.reportNote}>Missing totals are shown from the matching saved history record.</p>}
                {detail.migration.error_message && <p role="alert" className={styles.jobError}>{detail.migration.error_message}</p>}
                <h3 className={styles.fileHeading}>File results</h3>
                {detail.items.length ? (
                  <div className={styles.tableWrapper} tabIndex={0} role="region" aria-label="File transfer results">
                    <table className={styles.table}>
                      <thead><tr><th scope="col">File</th><th scope="col">Status</th><th scope="col">Bytes copied</th><th scope="col">Error</th></tr></thead>
                      <tbody>
                        {detail.items.map(i => (
                          <tr key={i.item_index}>
                            <td>{i.file_name || i.source_file_id}</td>
                            <td><span className={badgeClass(i.status)}>{label(i.status)}</span></td>
                            <td>{displayNumber(i.transferred_bytes)}</td>
                            <td className={i.error_message ? styles.errorText : styles.subtext}>{i.error_message || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <div className={styles.empty}><h3>No file results recorded</h3><p>The backend did not return individual file results for this migration.</p></div>}
              </>
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
}
