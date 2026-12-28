"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import CloudProviderLabel from "../components/CloudProviderLabel";
import { apiJson } from "../../lib/api";
import styles from "./page.module.css";

type Account = {
  id: string;
  provider: string;
  account_email: string;
  is_active: boolean;
  has_token: boolean;
};

type Direction = "one_way" | "two_way";
type DraftForm = {
  name: string;
  master: string;
  child: string;
  direction: Direction;
  interval: number;
};
type Draft = DraftForm & { id: string };

const intervals = [
  { value: 15, label: "Every 15 minutes" },
  { value: 30, label: "Every 30 minutes" },
  { value: 60, label: "Every hour" },
  { value: 360, label: "Every 6 hours" },
  { value: 1440, label: "Every day" },
];

const initialForm: DraftForm = {
  name: "",
  master: "",
  child: "",
  direction: "one_way",
  interval: 15,
};

const providerNames: Record<string, string> = {
  google_drive: "Google Drive",
  dropbox: "Dropbox",
  box: "Box",
  sharepoint: "SharePoint",
  onedrive: "OneDrive",
};

function providerName(provider: string) {
  return Object.prototype.hasOwnProperty.call(providerNames, provider)
    ? providerNames[provider] ?? provider
    : provider;
}

function isAccount(value: unknown): value is Account {
  if (!value || typeof value !== "object") return false;
  const a = value as Record<string, unknown>;
  return (
    typeof a.id === "string" &&
    typeof a.provider === "string" &&
    typeof a.account_email === "string" &&
    typeof a.is_active === "boolean" &&
    typeof a.has_token === "boolean"
  );
}

function AccountDisplay({ account }: { account?: Account }) {
  if (!account) return <span className={styles.muted}>Account not available</span>;
  return (
    <div className={styles.accountDisplay}>
      <strong><CloudProviderLabel provider={account.provider} size={24}>{providerName(account.provider)}</CloudProviderLabel></strong>
      <span>{account.account_email}</span>
    </div>
  );
}

export default function AutoSyncPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<DraftForm>(initialForm);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const editor = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadAccounts() {
      setLoading(true);
      setError("");
      try {
        const response = await apiJson<{ accounts: unknown }>("/cloud-accounts/manage", {
          signal: controller.signal,
        });
        if (!Array.isArray(response.accounts)) {
          throw new Error("The server returned an unexpected account response.");
        }
        if (response.accounts.some((value) => !isAccount(value))) {
          throw new Error("Account response does not match the expected format.");
        }
        if (!controller.signal.aborted) {
          // A draft may only use currently connected accounts with saved credentials.
          setAccounts(response.accounts.filter(isAccount).filter(a => a.is_active && a.has_token));
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setAccounts([]);
          setError(err instanceof Error ? err.message : "Unable to load cloud accounts.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadAccounts();
    return () => controller.abort();
  }, [reload]);

  // These are providers with migration endpoints in the supplied API documentation.
  // Auto Sync scheduling is NOT available for any provider yet.
  const selectable = accounts.filter(account =>
    ["google_drive", "dropbox", "box"].includes(account.provider)
  );
  const selectedMaster = selectable.find(a => a.id === form.master);
  const selectedChild = selectable.find(a => a.id === form.child);
  const canEdit = !loading && !error && selectable.length >= 2;

  useEffect(() => {
    if (editorOpen) editor.current?.scrollIntoView({ block: "nearest" });
  }, [editorOpen]);

  function openEditor(draft?: Draft) {
    setEditing(draft?.id ?? null);
    setForm(draft ? {
      name: draft.name, master: draft.master, child: draft.child,
      direction: draft.direction, interval: draft.interval,
    } : initialForm);
    setFormError("");
    setMessage("");
    setEditorOpen(true);
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditing(null);
    setFormError("");
    setForm(initialForm);
  }

  function submitDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const name = form.name.trim();
    if (!name) return setFormError("Enter a sync name.");
    if (!canEdit || !selectedMaster || !selectedChild) {
      return setFormError("Choose two available connected accounts.");
    }
    if (form.master === form.child) return setFormError("Master and child must be different accounts.");
    if (!intervals.some(interval => interval.value === form.interval)) {
      return setFormError("Choose an available synchronization interval.");
    }
    const draft = { ...form, name, id: editing ?? crypto.randomUUID() };
    setDrafts(current => editing
      ? current.map(item => item.id === editing ? draft : item)
      : [...current, draft]);
    setMessage(editing ? "Draft updated for this page session." : "Draft added for this page session.");
    closeEditor();
  }

  function removeDraft(draft: Draft) {
    setDrafts(current => current.filter(item => item.id !== draft.id));
    if (editing === draft.id) closeEditor();
    setMessage(`Draft "${draft.name}" removed. No cloud files were changed.`);
  }

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1>Auto Sync</h1>
            <p>Configure synchronization between your cloud accounts.</p>
          </div>
          <button type="button" className={styles.primary} disabled={!canEdit || editorOpen}
            onClick={() => openEditor()}>+ Create sync</button>
        </header>

        <section className={styles.banner}>
          <div>
            <h2>Keep your clouds in sync.</h2>
            <p>Choose the master and child accounts, the sync direction and the preferred interval.</p>
          </div>
          <span aria-hidden="true" className={styles.bannerIcon}>↻</span>
        </section>

        <div className={styles.notice} role="status">
          <strong>Configuration preview</strong>
          <p>Connected accounts are loaded from your backend. These draft rules are temporary and clear when you leave or refresh this page. Background scheduling and sync execution are not connected yet.</p>
        </div>

        {error && <div className={styles.error} role="alert">
          <div><strong>Unable to load accounts</strong><p>{error}</p></div>
          <button type="button" className={styles.secondary} onClick={() => setReload(n => n + 1)}>Retry</button>
        </div>}

        <section className={styles.stats} aria-label="Auto Sync overview">
          <article className={styles.stat}><p>Available accounts</p><strong>{loading || error ? "—" : selectable.length}</strong></article>
          <article className={styles.stat}><p>Draft configurations</p><strong>{drafts.length}</strong></article>
          <article className={styles.stat}><p>Automatic scheduling</p><strong className={styles.pendingText}>Pending</strong></article>
        </section>

        <div className={styles.accountBar}>
          <span>{loading ? "Loading connected accounts…" : error ? "Account status unavailable" : "Select linked Google Drive, Dropbox or Box accounts."}</span>
          <div className={styles.accountActions}>
            <Link href="/cloud-accounts" className={styles.textLink}>Manage cloud accounts →</Link>
            <button className={styles.secondary} type="button" disabled={loading} onClick={() => setReload(n => n + 1)}>Refresh accounts</button>
          </div>
        </div>

        {!loading && !error && selectable.length < 2 && <div className={styles.notice}>
          Connect at least two available accounts before creating a sync draft. SharePoint integration is not available yet.
        </div>}

        {editorOpen && (
          <section ref={editor} className={styles.editor} aria-label={editing ? "Edit sync draft" : "Create sync draft"}>
            <div className={styles.sectionHeader}>
              <h2>{editing ? "Edit sync draft" : "Create sync draft"}</h2>
              <button type="button" className={styles.secondary} onClick={closeEditor}>Cancel</button>
            </div>
            <form onSubmit={submitDraft} noValidate>
              <div className={styles.field}>
                <label htmlFor="sync-name">Sync name</label>
                <input id="sync-name" value={form.name} maxLength={80} placeholder="e.g. Office Backup" autoFocus
                  onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setFormError(""); }} />
              </div>
              <div className={styles.accountGrid}>
                <div className={styles.cloudBox}>
                  <span className={styles.eyebrow}>MASTER ACCOUNT</span>
                  <label htmlFor="sync-master">Choose master cloud</label>
                  <select id="sync-master" value={form.master} disabled={!canEdit}
                    onChange={e => { const master = e.target.value; setForm(f => ({ ...f, master, child: f.child === master ? "" : f.child })); setFormError(""); }}>
                    <option value="">Select master account</option>
                    {selectable.map(a => <option key={a.id} value={a.id}>{providerName(a.provider)} — {a.account_email}</option>)}
                  </select>
                  {selectedMaster && <AccountDisplay account={selectedMaster} />}
                </div>
                <span className={styles.flowArrow} aria-hidden="true">{form.direction === "one_way" ? "→" : "⇄"}</span>
                <div className={styles.cloudBox}>
                  <span className={styles.eyebrow}>CHILD ACCOUNT</span>
                  <label htmlFor="sync-child">Choose child cloud</label>
                  <select id="sync-child" value={form.child} disabled={!canEdit || !form.master}
                    onChange={e => { setForm(f => ({ ...f, child: e.target.value })); setFormError(""); }}>
                    <option value="">Select child account</option>
                    {selectable.filter(a => a.id !== form.master).map(a => <option key={a.id} value={a.id}>{providerName(a.provider)} — {a.account_email}</option>)}
                  </select>
                  {selectedChild && <AccountDisplay account={selectedChild} />}
                </div>
              </div>

              <fieldset className={styles.direction}>
                <legend>Synchronization direction</legend>
                <div className={styles.directionGrid}>
                  {([
                    { value: "one_way", title: "One-way sync", icon: "→", description: "Copy changes from master to child only. Child changes do not affect master." },
                    { value: "two_way", title: "Two-way sync", icon: "⇄", description: "Synchronize changes in either direction. Conflict handling must be defined before enabling." },
                  ] as const).map(option => (
                    <label key={option.value} className={form.direction === option.value ? styles.directionActive : styles.directionCard}>
                      <input type="radio" name="sync-direction" value={option.value} checked={form.direction === option.value}
                        onChange={() => setForm(f => ({ ...f, direction: option.value }))} />
                      <div><strong>{option.icon} {option.title}</strong><p>{option.description}</p></div>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className={styles.field}>
                <label htmlFor="sync-interval">Preferred sync frequency</label>
                <select id="sync-interval" value={form.interval} onChange={e => setForm(f => ({ ...f, interval: Number(e.target.value) }))}>
                  {intervals.map(interval => <option key={interval.value} value={interval.value}>{interval.label}</option>)}
                </select>
              </div>
              {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
              <div className={styles.editorActions}>
                <button type="button" className={styles.secondary} onClick={closeEditor}>Cancel</button>
                <button type="submit" className={styles.primary} disabled={!canEdit}>{editing ? "Update draft" : "Add draft"}</button>
              </div>
            </form>
          </section>
        )}

        <section className={styles.configurations}>
          <div className={styles.sectionHeader}>
            <div><h2>Sync configurations</h2><p>Review and edit your temporary draft rules.</p></div>
            <span className={styles.badge}>{drafts.length} draft{drafts.length !== 1 ? "s" : ""}</span>
          </div>
          {message && <p className={styles.message} role="status">{message}</p>}
          {!drafts.length ? (
            <div className={styles.empty}>
              <span aria-hidden="true" className={styles.emptyIcon}>↻</span>
              <h3>No sync drafts yet</h3>
              <p>Create a configuration to prepare your first sync rule.</p>
              <button className={styles.primary} type="button" disabled={!canEdit || editorOpen} onClick={() => openEditor()}>+ Create sync</button>
            </div>
          ) : (
            <div className={styles.draftGrid}>
              {drafts.map(draft => (
                <article className={styles.draftCard} key={draft.id}>
                  <div className={styles.sectionHeader}><h3>{draft.name}</h3><span className={styles.badge}>Draft</span></div>
                  <div className={styles.draftFlow}>
                    <div><AccountDisplay account={accounts.find(a => a.id === draft.master)} /><span className={styles.muted}>Master</span></div>
                    <span className={styles.flowArrow} aria-label={draft.direction === "one_way" ? "One-way" : "Two-way"}>{draft.direction === "one_way" ? "→" : "⇄"}</span>
                    <div><AccountDisplay account={accounts.find(a => a.id === draft.child)} /><span className={styles.muted}>Child</span></div>
                  </div>
                  <div className={styles.draftMeta}><span>{draft.direction === "one_way" ? "One-way sync" : "Two-way sync"}</span><span>{intervals.find(i => i.value === draft.interval)?.label}</span></div>
                  <p className={styles.muted}>Not scheduled. Backend integration required.</p>
                  <div className={styles.draftActions}>
                    <button type="button" className={styles.secondary} disabled={!canEdit} onClick={() => openEditor(draft)}>Edit</button>
                    <button type="button" className={styles.danger} onClick={() => removeDraft(draft)}>Remove draft</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
