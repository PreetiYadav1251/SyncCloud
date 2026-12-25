"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./page.module.css";

import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // function handleLogin(event: FormEvent<HTMLFormElement>) {
  //   event.preventDefault();
  //   setMessage("");
  //   const emailInput = event.currentTarget.elements.namedItem("email");
  //   const next = {
  //     email: !email.trim()
  //       ? "Enter your email address."
  //       : emailInput instanceof HTMLInputElement && emailInput.validity.typeMismatch
  //         ? "Enter a valid email address."
  //         : "",
  //     password: !password ? "Enter your password." : "",
  //   };
  //   setErrors(next);
  //   if (next.email || next.password) {
  //     const input = event.currentTarget.elements.namedItem(next.email ? "email" : "password");
  //     if (input instanceof HTMLInputElement) input.focus();
  //     return;
  //   }

  //   // Only client-side validation. No authentication API exists in the supplied backend.
  //   setPassword("");
  //   setShowPassword(false);
  //   setMessage("Form validation passed. Sign-in is not available yet; no credentials were sent.");
  // }

  async function handleLogin(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  if (loading) return;

  setMessage("");

  const emailInput =
    event.currentTarget.elements.namedItem("email");

  const next = {
    email: !email.trim()
      ? "Enter your email address."
      : emailInput instanceof HTMLInputElement &&
        emailInput.validity.typeMismatch
      ? "Enter a valid email address."
      : "",

    password: !password
      ? "Enter your password."
      : "",
  };

  setErrors(next);

  if (next.email || next.password) {
    const input =
      event.currentTarget.elements.namedItem(
        next.email ? "email" : "password"
      );

    if (input instanceof HTMLInputElement) {
      input.focus();
    }

    return;
  }

  setLoading(true);

  try {
    const supabase = createClient();

    const { error } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    if (error) {
      setMessage(error.message);
      return;
    }

    setPassword("");
    setShowPassword(false);

    router.replace("/dashboard");
    router.refresh();

  } catch {
    setMessage(
      "Unable to sign in. Please try again."
    );
  } finally {
    setLoading(false);
  }
}

  return (
    <main className={styles.page}>
      <section className={styles.brandSection}>
        <Link href="/" className={styles.logo} aria-label="SyncCloud home">
          <span className={styles.logoIcon} aria-hidden="true">☁</span> SyncCloud
        </Link>
        <div className={styles.brandContent}>
          <h1>Your clouds.<br /><span>One place.</span></h1>
          <p>Manage cloud storage and review file transfers from a single workspace.</p>
        </div>
        <Link href="/" className={styles.homeLink}>← Back to Home</Link>
      </section>

      <section className={styles.formSection}>
        <div className={styles.card}>
          <header className={styles.heading}>
            <h2>Welcome back</h2>
            <p>Log in to your SyncCloud account.</p>
          </header>

          {/* <div className={styles.notice} role="status">
            <strong>Authentication not connected</strong>
            <p>Development mode. Use test inputs only; account login is not available yet.</p>
          </div> */}

          <form onSubmit={handleLogin} noValidate>
            <div className={styles.inputGroup}>
              <label htmlFor="email">Email address</label>
              <input id="email" name="email" type="email" placeholder="you@example.com"
                value={email} onChange={e => { setEmail(e.target.value); setErrors(previous => ({ ...previous, email: "" })); setMessage(""); }}
                autoComplete="email" required aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined} />
              {errors.email && <p className={styles.fieldError} id="email-error" role="alert">{errors.email}</p>}
            </div>
            <div className={styles.inputGroup}>
              <label htmlFor="password">Password</label>
              <div className={styles.passwordWrapper}>
                <input id="password" name="password" type={showPassword ? "text" : "password"} placeholder="Enter your password"
                  value={password} onChange={e => { setPassword(e.target.value); setErrors(previous => ({ ...previous, password: "" })); setMessage(""); }}
                  autoComplete="current-password" required aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-error" : undefined} />
                <button type="button" className={styles.passwordToggle} onClick={() => setShowPassword(previous => !previous)}
                  aria-controls="password" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
              </div>
              {errors.password && <p className={styles.fieldError} id="password-error" role="alert">{errors.password}</p>}
            </div>
            {/* <button type="submit" className={styles.primary}>Validate login form</button> */}
            <button type="submit" className={styles.primary} disabled={loading}> {loading ? "Signing in..." : "Log in"} </button>
            {message && <p className={styles.message} role="status">{message}</p>}
          </form>

          <p className={styles.switchText}>Don&apos;t have an account? <Link href="/register">Sign up</Link></p>
        </div>
      </section>
    </main>
  );
}
