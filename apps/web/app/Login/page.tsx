
"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // FastAPI integration will be added later.
    setMessage("Login API integration is pending.");
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>

        <div className={styles.brand}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoIcon}>☁</span>
            SyncCloud
          </Link>

          <p>Your clouds. One place.</p>
        </div>

        <div className={styles.card}>

          <div className={styles.heading}>
            <h1>Welcome to SyncCloud</h1>
          </div>

          <form onSubmit={handleLogin}>

            <div className={styles.inputGroup}>
              <label htmlFor="email">Email address</label>

              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="password">Password</label>

              <div className={styles.passwordWrapper}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className={styles.loginButton}
            >
              Log in
            </button>

            {message && (
              <p className={styles.message} role="status">
                {message}
              </p>
            )}

          </form>

          <p className={styles.signupText}>
            Don't have an account?{" "}
            <Link href="/register">Sign up</Link>
          </p>

        </div>

        <Link href="/" className={styles.backLink}>
          ← Back to Home
        </Link>

      </div>
    </main>
  );
}
