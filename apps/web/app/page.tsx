"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CloudProviderLogo from "./components/CloudProviderLogo";
import styles from "./page.module.css";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const providers = [
  { name: "Google Drive", supported: true },
  { name: "Dropbox", supported: true },
  { name: "OneDrive", supported: false },
  { name: "Box", supported: false },
  { name: "ShareFile", supported: false },
];
const features = [
  { icon: "☁", title: "Connect your clouds", description: "Link Google Drive and Dropbox accounts and review their account and storage information." },
  { icon: "⇄", title: "Copy selected files", description: "Choose source and destination accounts, select eligible files, and review before copying." },
  { icon: "▤", title: "Browse cloud files", description: "View saved file and folder listings from connected accounts." },
  { icon: "◷", title: "Track migration history", description: "Review recorded transfers, outcomes, timestamps and individual file results." },
  { icon: "↓", title: "Download migration reports", description: "Export saved migration details and per-file outcomes as a CSV report." },
  { icon: "✓", title: "Review transfer results", description: "Check successful and unsuccessful file results before attempting another transfer." },
];

export default function Home() {
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    const controller = new AbortController();
    async function checkBackend() {
      if (!API_URL) {
        if (!controller.signal.aborted) setBackendStatus("offline");
        return;
      }
      try {
        const response = await fetch(`${API_URL}/health`, { cache: "no-store", signal: controller.signal });
        if (!controller.signal.aborted) setBackendStatus(response.ok ? "online" : "offline");
      } catch {
        if (!controller.signal.aborted) setBackendStatus("offline");
      }
    }
    void checkBackend();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setBackendStatus(previous => previous === "checking" ? "offline" : previous);
    }, 10000);
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, []);

  return (
    <div className={styles.container} id="home">
      <header className={styles.header}>
        <nav className={styles.navbar} aria-label="Main navigation">
          <Link href="/" className={styles.logo} aria-label="SyncCloud home">
            <span className={styles.logoIcon} aria-hidden="true">☁</span> SyncCloud
          </Link>
          <div className={styles.navLinks}>
            <a href="#home">Home</a>
            <a href="#clouds">Clouds</a>
            <a href="#transfers">How it works</a>
            <a href="#features">Features</a>
            <a href="#about">About</a>
          </div>
          <div className={styles.navActions}>
            <Link href="/login" className={styles.loginButton}>Log in</Link>
            <Link href="/register" className={styles.primaryButton}>Register →</Link>
          </div>
        </nav>
      </header>

      <main>
        <section className={styles.hero} aria-label="Introduction">
          <div className={styles.heroContent}>
            <h1>Connect your clouds.<br /><span>Move files with ease.</span></h1>
            <p className={styles.description}>SyncCloud brings cloud accounts, file transfers, and migration history together in one simple workspace.</p>
            <div className={styles.heroActions}>
              <Link href="/register" className={styles.primaryButton}>Get started →</Link>
              <a href="#features" className={styles.secondaryButton}>Explore features</a>
            </div>
            <div className={styles.statusLine} role="status">
              <span className={backendStatus === "online" ? styles.statusOnline : backendStatus === "offline" ? styles.statusOffline : styles.statusChecking} aria-hidden="true" />
              {backendStatus === "online" ? "Backend reachable" : backendStatus === "offline" ? "Backend unavailable" : "Checking backend…"}
            </div>
          </div>

          <div className={styles.heroVisual}>
            <div className={styles.visualHeader}>
              <div><h2>Cloud-to-cloud transfer</h2><p>Current transfer flow</p></div>
              <span className={styles.visualIcon} aria-hidden="true">⇄</span>
            </div>
            <div className={styles.transferGraphic}>
              <div className={styles.cloudTile}>
                <CloudProviderLogo provider="google_drive" className={styles.providerIcon} />
                <strong>Google Drive</strong>
              </div>
              <div className={styles.transferArrow} aria-label="Bidirectional transfer">⇄</div>
              <div className={styles.cloudTile}>
                <CloudProviderLogo provider="dropbox" className={styles.providerIcon} />
                <strong>Dropbox</strong>
              </div>
            </div>
            <div className={styles.visualSteps}>
              <div><span aria-hidden="true">☁</span><strong>Connect</strong></div>
              <div><span aria-hidden="true">▤</span><strong>Select</strong></div>
              <div><span aria-hidden="true">⇄</span><strong>Transfer</strong></div>
            </div>
            <p className={styles.visualNote}>Copy individual files between supported cloud accounts. Original files remain unchanged.</p>
          </div>
        </section>

        <section className={styles.cloudSection} id="clouds">
          <div className={styles.sectionHeading}>
            <h2>Cloud storage providers</h2>
            <p>Start with Google Drive and Dropbox. More integrations are planned.</p>
          </div>
          <div className={styles.providerGrid}>
            {providers.map(provider => (
              <article className={styles.providerCard} key={provider.name}>
                <CloudProviderLogo provider={provider.name} className={styles.providerIcon} />
                <h3>{provider.name}</h3>
                <span className={provider.supported ? styles.supported : styles.planned}>{provider.supported ? "Integration available" : "Planned"}</span>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.featuresSection} id="features">
          <div className={styles.sectionHeading}>
            <h2>Everything for your migration workflow</h2>
            <p>Manage linked accounts, transfer individual files and review saved results.</p>
          </div>
          <div className={styles.featureGrid}>
            {features.map(feature => (
              <article className={styles.feature} key={feature.title}>
                <span className={styles.featureIcon} aria-hidden="true">{feature.icon}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.howSection} id="transfers">
          <div className={styles.sectionHeading}>
            <h2>How SyncCloud works</h2>
            <p>A simple workflow for copying files between connected accounts.</p>
          </div>
          <div className={styles.stepGrid}>
            {[
              { title: "Connect accounts", text: "Link your Google Drive and Dropbox accounts using their OAuth flows." },
              { title: "Select files", text: "Choose a source, destination and eligible individual files." },
              { title: "Review and transfer", text: "Confirm the selection, wait for results, and review your migration history." },
            ].map((step, index) => (
              <article className={styles.stepCard} key={step.title}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.aboutSection} id="about">
          <div>
            <h2>Our vision: one-click, complete cloud migration.</h2>
            <p>SyncCloud aims to simplify complete drive and folder transfers while preserving folder structure, filenames and data integrity.</p>
          </div>
          <div className={styles.roadmap}>
            <h3>In development</h3>
            <ul>
              <li>Full folder and drive migration with hierarchy preservation.</li>
              <li>AI-assisted migration planning, verification and retries.</li>
              <li>Additional cloud providers and further migration reliability improvements.</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link href="/" className={styles.logo}><span className={styles.logoIcon} aria-hidden="true">☁</span> SyncCloud</Link>
        <div className={styles.footerLinks}><a href="#clouds">Cloud providers</a><a href="#features">Features</a><a href="#transfers">How it works</a><a href="#about">Project vision</a></div>
        <p>© SyncCloud · Development preview</p>
      </footer>
    </div>
  );
}
