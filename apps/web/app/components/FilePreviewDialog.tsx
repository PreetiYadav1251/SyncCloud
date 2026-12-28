"use client";

import { useEffect, useRef, useState } from "react";
import { authenticatedFetch } from "../../lib/api";
import { readPreview, type PreviewKind } from "./file-preview";
import styles from "./file-preview.module.css";

export type FilePreviewTarget = {
  accountId: string;
  fileId: string;
  fileName: string;
  providerName?: string;
  detail?: string;
};

type PreviewResult =
  | { kind: "error"; message: string }
  | { kind: "text"; text: string }
  | { kind: Exclude<PreviewKind, "text">; url: string };

export default function FilePreviewDialog({ target, onClose }: {
  target: FilePreviewTarget;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, setResult] = useState<PreviewResult | null>(null);
  const { accountId, fileId, fileName, providerName, detail } = target;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | null = null;
    const endpoint = `/cloud-accounts/${encodeURIComponent(accountId)}/files/${encodeURIComponent(fileId)}/preview`;
    authenticatedFetch(endpoint, { signal: controller.signal, redirect: "error" })
      .then(readPreview)
      .then(content => {
        if (controller.signal.aborted) return;
        if (content.kind === "text") {
          setResult({ kind: "text", text: content.text });
        } else {
          objectUrl = URL.createObjectURL(content.blob);
          setResult({ kind: content.kind, url: objectUrl });
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ kind: "error", message: error instanceof Error ? error.message : "Unable to preview this file." });
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accountId, fileId]);

  function close() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="shared-preview-title" onCancel={event => { event.preventDefault(); close(); }}>
      <header className={styles.header}>
        <span className={styles.fileIcon} aria-hidden="true">▤</span>
        <div className={styles.title}>
          <h2 id="shared-preview-title">{fileName}</h2>
          {(providerName || detail) && <p>{[providerName, detail].filter(Boolean).join(" · ")}</p>}
        </div>
        <button type="button" className={styles.close} aria-label="Close file preview" onClick={close}>×</button>
      </header>
      {!result ? (
        <div className={styles.fallback} role="status"><span className={styles.loadingSpinner} aria-hidden="true" /><h3>Loading file preview…</h3></div>
      ) : result.kind === "error" ? (
        <div className={styles.fallback} role="alert"><span aria-hidden="true">▤</span><h3>Preview unavailable</h3><p>{result.message}</p></div>
      ) : result.kind === "text" ? (
        <pre className={styles.textViewer}>{result.text}</pre>
      ) : result.kind === "image" ? (
        <div className={styles.mediaViewer}>
          {/* eslint-disable-next-line @next/next/no-img-element -- private, in-memory blob URL */}
          <img src={result.url} alt={fileName} />
        </div>
      ) : result.kind === "pdf" ? (
        <div className={styles.viewer}><object data={result.url} type="application/pdf" aria-label={`PDF preview of ${fileName}`}><p className={styles.note}>Your browser cannot display this PDF inline.</p></object></div>
      ) : result.kind === "video" ? (
        <div className={styles.mediaViewer}><video src={result.url} controls preload="metadata" aria-label={fileName} /></div>
      ) : (
        <div className={styles.mediaViewer}><audio src={result.url} controls preload="metadata" aria-label={fileName} /></div>
      )}
      <footer className={styles.footer}><button type="button" className={styles.footerButton} onClick={close}>Close</button></footer>
    </dialog>
  );
}
