"use client";
import { useEffect, useRef, useState } from "react";
import { getTransferJob, getPendingDuplicates, submitDuplicateDecision, type DuplicateItem, type Decision } from "../../lib/transfer-api";
import styles from "./duplicate-decision.module.css";

type Pending = {jobId: string; item: DuplicateItem};
const message = (e: unknown) => e instanceof Error ? e.message : "Unexpected error";
export default function DuplicateDecisionDialog({ jobId, onDecisionSaved, onClose }: { jobId?: string; onDecisionSaved?: () => void; onClose?: () => void }) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pollError, setPollError] = useState("");
  const [decisionError, setDecisionError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const submitting = useRef(false);
  const generation = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = pending[0];
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const version = generation.current;
      try {
        const job = jobId ? await getTransferJob(jobId, controller.signal) : null;
        const responses = jobId && job?.status === "paused" && job.pause_reason === "duplicate_decision" ? [await getPendingDuplicates(jobId, controller.signal)] : [];
        if (!controller.signal.aborted && !submitting.current && version === generation.current) {
          setPending(responses.flatMap(r => r.duplicates.map(item => ({jobId: r.job_id, item}))));
          setPollError("");
        }
      } catch (e) {
        if (!controller.signal.aborted && version === generation.current) setPollError(message(e));
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 5000);
      }
    }
    void poll();
    return () => {controller.abort(); clearTimeout(timer);};
  }, [revision, jobId]);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (active && !dismissed && !d.open) d.showModal();
    else if ((!active || dismissed) && d.open) d.close();
  }, [active, dismissed]);
  async function decide(decision: Decision) {
    if (!active || submitting.current) return;
    submitting.current = true;
    generation.current++;
    setBusy(true); setDecisionError("");
    try {
      const result = await submitDuplicateDecision(active.jobId, active.item.item_id, decision);
      if (!result.success) throw new Error("Decision not confirmed.");
      setPending(old => old.filter(p => p.jobId !== active.jobId || p.item.item_id !== active.item.item_id));
      if (pending.length === 1) onClose?.();
      onDecisionSaved?.();
      setNotice(`Decision saved: ${result.decision}. Job status: ${result.job_status}.`);
    } catch (e) { setDecisionError(message(e)); }
    finally { submitting.current = false; setBusy(false); setRevision(n => n + 1); }
  }
  return <>
    {jobId && onClose && !active && <div className={styles.notice}><span>{pollError ? "Unable to load duplicate decisions." : "Checking for pending duplicate decisions…"}</span> <button type="button" className={styles.secondary} onClick={onClose}>Close</button></div>}
    {pollError && <p className={styles.error} role="status">Duplicate status unavailable: {pollError}. Retrying automatically.</p>}
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {active && dismissed && <button className={styles.secondary} onClick={() => setDismissed(false)}>Review {pending.length} pending duplicate decision(s)</button>}
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="content-duplicate-title" onCancel={e => {e.preventDefault(); if (!busy) { setDismissed(true); onClose?.(); }}}>
      {active && <>
        <h2 id="content-duplicate-title">Duplicate content detected</h2>
        <p>Transfer paused. A file with matching content checksum and size exists in the destination.</p>
        <div className={styles.file}><strong>{active.item.file_name}</strong><p>{active.item.file_size.toLocaleString()} bytes</p><small>Job: {active.jobId}</small></div>
        <h3>Matching destination files</h3>
        <ul className={styles.matches}>{active.item.duplicate_matches.map(m => <li key={`${m.parent_id}:${m.id}`}><strong>{m.name}</strong><small>Box file ID: {m.id} · Folder: {m.parent_id === "0" ? "Root" : m.parent_id}</small></li>)}</ul>
        <p>Skip leaves both clouds unchanged for this file. Proceed saves permission to copy. Actual execution depends on worker support.</p>
        {decisionError && <p className={styles.error} role="alert">{decisionError}</p>}
        <div className={styles.actions}>
          <button className={styles.secondary} disabled={busy} onClick={() => { setDismissed(true); onClose?.(); }}>Decide later</button>
          <button className={styles.primary} disabled={busy} onClick={() => void decide("skip")}>Skip file</button>
          <button className={styles.secondary} disabled={busy} onClick={() => void decide("proceed")}>Proceed</button>
        </div>
        {busy && <p role="status">Saving decision…</p>}
      </>}
    </dialog>
  </>;
}
