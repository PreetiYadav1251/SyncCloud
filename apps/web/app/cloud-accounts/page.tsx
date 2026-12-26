"use client";

import Link from "next/link";
import Sidebar from "../components/Sidebar";
import styles from "./page.module.css";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../lib/api";

// ============================================================
// TYPES
// ============================================================

type Account = {
  id: string;
  provider: string;
  account_email: string;
  account_name: string | null;
  is_active: boolean;
  has_token: boolean;
  last_file_update: string | null;
};

type Quota = {
  used: number;
  limit: number | null;
};

// ============================================================
// CLOUD PROVIDERS
// ============================================================

const providers = [
  {
    id: "google_drive",
    name: "Google Drive",
    icon: "GD",
    color: "#18844b",
    available: true,
    description: "Google Drive files and folders",
  },
  {
    id: "dropbox",
    name: "Dropbox",
    icon: "DB",
    color: "#0061ff",
    available: true,
    description: "Dropbox files and folders",
  },
  {
    id: "onedrive",
    name: "OneDrive",
    icon: "OD",
    color: "#0078d4",
    available: false,
    description: "Microsoft OneDrive storage",
  },
  {
    id: "box",
    name: "Box",
    icon: "BX",
    color: "#0057d9",
    available: false,
    description: "Box cloud file storage",
  },
  {
    id: "sharefile",
    name: "ShareFile",
    icon: "SF",
    color: "#6355a5",
    available: false,
    description: "ShareFile cloud file storage",
  },
];

// ============================================================
// HELPER FUNCTIONS
// ============================================================

const nameOf = (provider: string) =>
  providers.find((item) => item.id === provider)?.name ||
  provider;

const size = (bytes: number) =>
  `${(bytes / 1024 ** 3).toFixed(2)} GiB`;

// ============================================================
// AUTHENTICATED API HELPER
// ============================================================

async function api(path: string, method = "GET") {
  const response = await apiFetch(path, {
    method,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : `HTTP ${response.status} from ${path}`
    );
  }

  if (data === null) {
    throw new Error(`Invalid JSON response from ${path}`);
  }

  return data;
}

// ============================================================
// CLOUD ACCOUNTS PAGE
// ============================================================

export default function CloudAccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);

  const [quotas, setQuotas] = useState<
    Record<string, Quota>
  >({});

  const [errors, setErrors] = useState<
    Record<string, string>
  >({});

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // ==========================================================
  // LOAD USER-SPECIFIC CLOUD ACCOUNTS
  // ==========================================================

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await api("/cloud-accounts/manage");

      if (!Array.isArray(data.accounts)) {
        throw new Error(
          "Invalid accounts response from backend."
        );
      }

      const rows: Account[] = data.accounts;

      setAccounts(rows);

      const nextQuotas: Record<string, Quota> = {};
      const nextErrors: Record<string, string> = {};

      await Promise.all(
        rows
          .filter(
            (account) =>
              account.is_active && account.has_token
          )
          .map(async (account) => {
            try {
              nextQuotas[account.id] = await api(
                `/cloud-accounts/${account.id}/quota`
              );
            } catch (err) {
              nextErrors[account.id] =
                err instanceof Error
                  ? err.message
                  : "Quota unavailable";
            }
          })
      );

      setQuotas(nextQuotas);
      setErrors(nextErrors);
    } catch (err) {
      setAccounts([]);
      setQuotas({});
      setErrors({});

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load accounts"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // ==========================================================
  // CONNECT GOOGLE DRIVE OR DROPBOX
  // ==========================================================

  async function connect(provider: string) {
    if (
      provider !== "google_drive" &&
      provider !== "dropbox"
    ) {
      return;
    }

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      const providerPath =
        provider === "google_drive"
          ? "google"
          : "dropbox";

      const data = await api(
        `/auth/${providerPath}/login?return_to_app=true`
      );

      const authorizationUrl =
        data.authorization_url ||
        data.auth_url ||
        data.url;

      if (
        typeof authorizationUrl !== "string" ||
        !authorizationUrl
      ) {
        throw new Error(
          "Backend did not return an OAuth authorization URL."
        );
      }

      const target = new URL(authorizationUrl);

      const allowedHost =
        provider === "google_drive"
          ? target.hostname === "accounts.google.com"
          : target.hostname === "www.dropbox.com" ||
            target.hostname === "dropbox.com";

      if (
        target.protocol !== "https:" ||
        !allowedHost
      ) {
        throw new Error(
          "Invalid OAuth authorization URL."
        );
      }

      window.location.assign(target.href);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to connect cloud account."
      );

      setBusy(false);
    }
  }

  // ==========================================================
  // SYNC AND DISCONNECT
  // ==========================================================

  async function action(
    account: Account,
    kind: "sync" | "disconnect"
  ) {
    if (
      kind === "disconnect" &&
      !window.confirm(
        `Disconnect ${account.account_email} from SyncCloud? Cloud files will not be deleted.`
      )
    ) {
      return;
    }

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      const result = await api(
        `/cloud-accounts/${account.id}/${kind}`,
        "POST"
      );

      if (kind === "sync") {
        setMessage(
          typeof result.total_files === "number"
            ? `Synchronized ${result.total_files} entries.`
            : "Cloud files synchronized successfully."
        );
      } else {
        setMessage("Account disconnected locally.");
      }

      await load();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Account action failed."
      );
    } finally {
      setBusy(false);
    }
  }

  // ==========================================================
  // ACCOUNT STATISTICS
  // ==========================================================

  const active = accounts.filter(
    (account) => account.is_active
  );

  const connected = active.filter(
    (account) =>
      account.has_token && Boolean(quotas[account.id])
  );

  const attention =
    active.length - connected.length;

  const total = connected.reduce(
    (sum, account) =>
      sum + (quotas[account.id]?.limit ?? 0),
    0
  );

  const quotaComplete =
    active.length === connected.length &&
    connected.every(
      (account) => quotas[account.id]?.limit != null
    );

  const stats = [
    {
      label: "Total accounts",
      value: accounts.length,
      color: "#1769e0",
      symbol: "☁",
    },
    {
      label: "Connected (verified)",
      value: connected.length,
      color: "#18844b",
      symbol: "✓",
    },
    {
      label: "Needs attention",
      value: attention,
      color: "#ad6600",
      symbol: "!",
    },
    {
      label: "Total storage",
      value: quotaComplete
        ? size(total)
        : "Unavailable",
      color: "#6855b9",
      symbol: "▤",
    },
  ];

  // ==========================================================
  // PAGE UI
  // ==========================================================

  return (
    <div className={styles.layout}>
      <Sidebar />

      <main className={styles.main}>
        {/* PAGE HEADER */}

        <header className={styles.header}>
          <div>
            <h1>Cloud Accounts</h1>

            <p>
              Connect and manage your cloud storage
              accounts.
            </p>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => void load()}
            disabled={loading || busy}
          >
            {loading
              ? "Refreshing…"
              : "↻ Refresh accounts"}
          </button>
        </header>

        {/* WELCOME BANNER */}

        <section className={styles.banner}>
          <div>
            <h2>Connect your clouds.</h2>

            <p>
              Link your source and destination accounts
              to start a migration.
            </p>
          </div>

          <Link
            href="/migration"
            className={styles.bannerButton}
          >
            New migration →
          </Link>
        </section>

        {/* LOADING ERROR */}

        {error && (
          <div
            className={styles.errorPanel}
            role="alert"
          >
            <div>
              <h3>Unable to load cloud accounts</h3>

              <p>{error}</p>

              <p>
                Check your login session and backend
                configuration, then try again.
              </p>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => void load()}
              disabled={loading || busy}
            >
              Retry
            </button>
          </div>
        )}

        {/* ACTION ERROR */}

        {actionError && (
          <div
            className={styles.errorPanel}
            role="alert"
          >
            <div>
              <h3>Account action failed</h3>
              <p>{actionError}</p>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setActionError("")}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUCCESS MESSAGE */}

        {message && (
          <div
            className={styles.successPanel}
            role="status"
          >
            <p>{message}</p>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setMessage("")}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ACCOUNT OVERVIEW */}

        <section
          className={styles.summaryGrid}
          aria-label="Account overview"
        >
          {stats.map((stat) => (
            <article
              className={styles.statCard}
              key={stat.label}
            >
              <span
                aria-hidden="true"
                className={styles.statIcon}
                style={{ color: stat.color }}
              >
                {stat.symbol}
              </span>

              <div className={styles.statContent}>
                <p>{stat.label}</p>

                <strong>
                  {loading || error
                    ? "—"
                    : stat.value}
                </strong>
              </div>
            </article>
          ))}
        </section>

        {/* CONNECT CLOUD PROVIDERS */}

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Connect a cloud</h2>

              <p>
                Choose your cloud storage provider.
              </p>
            </div>
          </div>

          <div className={styles.providerGrid}>
            {providers.map((provider) => (
              <article
                className={styles.providerCard}
                key={provider.id}
              >
                <div className={styles.providerTop}>
                  <span
                    className={styles.providerIcon}
                    style={{ color: provider.color }}
                    aria-hidden="true"
                  >
                    {provider.icon}
                  </span>

                  <span
                    className={
                      provider.available
                        ? styles.badgeConnected
                        : styles.badgeNeutral
                    }
                  >
                    {provider.available
                      ? "Supported"
                      : "Coming soon"}
                  </span>
                </div>

                <h3>{provider.name}</h3>

                <p>{provider.description}</p>

                <button
                  type="button"
                  className={
                    provider.available
                      ? styles.connectButton
                      : styles.pendingButton
                  }
                  disabled={
                    !provider.available ||
                    busy ||
                    loading
                  }
                  onClick={() =>
                    void connect(provider.id)
                  }
                >
                  {!provider.available
                    ? "Not available yet"
                    : busy
                    ? "Please wait…"
                    : "Connect account →"}
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* CONNECTED ACCOUNTS */}

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Connected accounts</h2>

              <p>
                Manage linked accounts, storage and
                file synchronization.
              </p>
            </div>

            <Link
              href="/dashboard"
              className={styles.textLink}
            >
              Open dashboard →
            </Link>
          </div>

          <div
            className={styles.accountPanel}
            aria-busy={loading || busy}
          >
            {loading ? (
              <div
                className={styles.emptyState}
                role="status"
              >
                <span
                  className={styles.spinner}
                  aria-hidden="true"
                />

                <h3>Loading accounts…</h3>

                <p>
                  Checking account connections and
                  storage.
                </p>
              </div>
            ) : error ? (
              <div className={styles.emptyState}>
                <h3>
                  Account information unavailable
                </h3>

                <p>
                  Saved accounts will appear here when
                  the backend responds.
                </p>
              </div>
            ) : accounts.length === 0 ? (
              <div className={styles.emptyState}>
                <span
                  className={styles.emptyIcon}
                  aria-hidden="true"
                >
                  ☁
                </span>

                <h3>No cloud accounts connected</h3>

                <p>
                  Choose Google Drive or Dropbox above
                  to link an account.
                </p>
              </div>
            ) : (
              accounts.map((account) => {
                const provider = providers.find(
                  (item) =>
                    item.id === account.provider
                );

                const quota = quotas[account.id];

                const verified =
                  account.is_active &&
                  account.has_token &&
                  Boolean(quota);

                const status = !account.is_active
                  ? "Disconnected"
                  : verified
                  ? "Connected"
                  : "Needs attention";

                const statusClass =
                  !account.is_active
                    ? styles.badgeNeutral
                    : verified
                    ? styles.badgeConnected
                    : styles.badgeWarning;

                const usedPercent =
                  quota &&
                  quota.limit != null &&
                  quota.limit > 0
                    ? Math.min(
                        100,
                        Math.max(
                          0,
                          (quota.used / quota.limit) *
                            100
                        )
                      )
                    : null;

                return (
                  <article
                    className={styles.accountRow}
                    key={account.id}
                  >
                    {/* ACCOUNT IDENTITY */}

                    <div className={styles.accountTop}>
                      <span
                        className={styles.providerIcon}
                        style={{
                          color:
                            provider?.color ||
                            "#64748b",
                        }}
                        aria-hidden="true"
                      >
                        {provider?.icon || "CL"}
                      </span>

                      <div
                        className={
                          styles.accountIdentity
                        }
                      >
                        <h3>
                          {account.account_name ||
                            account.account_email ||
                            nameOf(account.provider)}
                        </h3>

                        <p>
                          {nameOf(account.provider)}
                          {" · "}
                          {account.account_email}
                        </p>
                      </div>

                      <span className={statusClass}>
                        {status}
                      </span>
                    </div>

                    {/* STORAGE DETAILS */}

                    <div
                      className={styles.accountDetails}
                    >
                      <div>
                        <p
                          className={
                            styles.detailLabel
                          }
                        >
                          Storage
                        </p>

                        <p>
                          {quota
                            ? `${size(
                                quota.used
                              )} used / ${
                                quota.limit == null
                                  ? "Unknown limit"
                                  : size(quota.limit)
                              }`
                            : "Unavailable"}
                        </p>

                        {usedPercent !== null && (
                          <div
                            className={
                              styles.progressTrack
                            }
                            role="progressbar"
                            aria-label="Storage used"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(
                              usedPercent
                            )}
                          >
                            <div
                              className={
                                styles.progressFill
                              }
                              style={{
                                width: `${usedPercent}%`,
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* LAST FILE UPDATE */}

                      <div>
                        <p
                          className={
                            styles.detailLabel
                          }
                        >
                          Last saved file update
                        </p>

                        <p>
                          {account.last_file_update
                            ? new Date(
                                account.last_file_update
                              ).toLocaleString()
                            : "Not available"}
                        </p>
                      </div>
                    </div>

                    {/* QUOTA ERROR */}

                    {errors[account.id] && (
                      <p
                        className={styles.quotaError}
                      >
                        {errors[account.id]}
                      </p>
                    )}

                    {/* ACCOUNT ACTION BUTTONS */}

                    <div
                      className={styles.accountActions}
                    >
                      <button
                        type="button"
                        className={styles.primaryButton}
                        disabled={
                          busy ||
                          loading ||
                          !account.is_active ||
                          !account.has_token
                        }
                        onClick={() =>
                          void action(account, "sync")
                        }
                      >
                        Sync files
                      </button>

                      <button
                        type="button"
                        className={
                          styles.secondaryButton
                        }
                        disabled={
                          busy ||
                          loading ||
                          ![
                            "google_drive",
                            "dropbox",
                          ].includes(account.provider)
                        }
                        onClick={() =>
                          void connect(account.provider)
                        }
                      >
                        Reconnect
                      </button>

                      <button
                        type="button"
                        className={styles.dangerButton}
                        disabled={
                          busy ||
                          loading ||
                          !account.is_active
                        }
                        onClick={() =>
                          void action(
                            account,
                            "disconnect"
                          )
                        }
                      >
                        Disconnect
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* INFORMATION CARDS */}

        <section className={styles.infoGrid}>
          <article className={styles.infoCard}>
            <h3>OAuth connections</h3>

            <p>
              Local development only. Disconnect removes
              saved tokens, not provider authorization.
              Cloud files are not deleted by disconnecting.
            </p>
          </article>

          <article className={styles.infoCard}>
            <h3>Ready to migrate?</h3>

            <p>
              Transfer files between connected Google
              Drive and Dropbox accounts.
            </p>

            <Link
              href="/migration"
              className={styles.textLink}
            >
              Open migration →
            </Link>
          </article>
        </section>
      </main>
    </div>
  );
}