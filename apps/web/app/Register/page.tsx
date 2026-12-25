"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [message, setMessage] = useState("");
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // function handleRegister(event: FormEvent<HTMLFormElement>) {
  //   event.preventDefault();
  //   setMessage("");
  //   const emailInput = event.currentTarget.elements.namedItem("email");
  //   const next = {
  //     name: !name.trim() ? "Enter your full name." : "",
  //     email: !email.trim()
  //       ? "Enter your email address."
  //       : emailInput instanceof HTMLInputElement && emailInput.validity.typeMismatch
  //         ? "Enter a valid email address."
  //         : "",
  //     password: password.length < 8 ? "Use at least 8 characters." : "",
  //     confirmPassword: !confirmPassword ? "Confirm your password." : confirmPassword !== password ? "Passwords do not match." : "",
  //   };
  //   setErrors(next);
  //   const invalidField = Object.keys(next).find(key => next[key as keyof typeof next]);
  //   if (invalidField) {
  //     const input = event.currentTarget.elements.namedItem(invalidField);
  //     if (input instanceof HTMLInputElement) input.focus();
  //     return;
  //   }

  //   // Only client-side validation. No account is created until the backend is connected.
  //   setPassword("");
  //   setConfirmPassword("");
  //   setShowPassword(false);
  //   setShowConfirm(false);
  //   setMessage("Form validation passed. Registration is not available yet; no account was created and no credentials were sent.");
  // }

  async function handleRegister(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  if (loading) return;

  setMessage("");

  const emailInput =
    event.currentTarget.elements.namedItem("email");

  const next = {
    name: !name.trim()
      ? "Enter your full name."
      : "",

    email: !email.trim()
      ? "Enter your email address."
      : emailInput instanceof HTMLInputElement &&
        emailInput.validity.typeMismatch
      ? "Enter a valid email address."
      : "",

    password: password.length < 8
      ? "Use at least 8 characters."
      : "",

    confirmPassword: !confirmPassword
      ? "Confirm your password."
      : confirmPassword !== password
      ? "Passwords do not match."
      : "",
  };

  setErrors(next);

  const invalidField = Object.keys(next).find(
    key => next[key as keyof typeof next]
  );

  if (invalidField) {
    const input =
      event.currentTarget.elements.namedItem(
        invalidField
      );

    if (input instanceof HTMLInputElement) {
      input.focus();
    }

    return;
  }

  setLoading(true);

  try {
    const supabase = createClient();

    const { data, error } =
      await supabase.auth.signUp({
        email: email.trim(),
        password,

        options: {
          data: {
            full_name: name.trim(),
          },

          emailRedirectTo:
            `${window.location.origin}/auth/callback`,
        },
      });

    if (error) {
      setMessage(error.message);
      return;
    }

    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirm(false);

    if (data.session) {
      router.replace("/dashboard");
      router.refresh();
      return;
    }

    setMessage(
      "Check your email for a confirmation link. " +
      "After confirming your email, you can log in."
    );

  } catch {
    setMessage(
      "Unable to register. Please try again."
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
          <h1>All your clouds.<br /><span>One powerful platform.</span></h1>
          <p>Connect your storage accounts, choose your files and manage migrations in one place.</p>
        </div>
        <Link href="/" className={styles.homeLink}>← Back to Home</Link>
      </section>

      <section className={styles.formSection}>
        <div className={styles.card}>
          <header className={styles.heading}>
            <h2>Create account</h2>
            <p>Get started with SyncCloud.</p>
          </header>
          {/* <div className={styles.notice} role="status">
            <strong>Authentication not connected</strong>
            <p>Development mode. Use test inputs only; account creation is not available yet.</p>
          </div> */}



          <form onSubmit={handleRegister} noValidate>
            <div className={styles.inputGroup}>
              <label htmlFor="name">Full name</label>
              <input id="name" name="name" type="text" placeholder="Enter your name"
                value={name} onChange={e => { setName(e.target.value); setErrors(previous => ({ ...previous, name: "" })); setMessage(""); }}
                autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} />
              {errors.name && <p id="name-error" className={styles.fieldError} role="alert">{errors.name}</p>}
            </div>
            <div className={styles.inputGroup}>
              <label htmlFor="email">Email address</label>
              <input id="email" name="email" type="email" placeholder="you@example.com"
                value={email} onChange={e => { setEmail(e.target.value); setErrors(previous => ({ ...previous, email: "" })); setMessage(""); }}
                autoComplete="email" required aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} />
              {errors.email && <p id="email-error" className={styles.fieldError} role="alert">{errors.email}</p>}
            </div>
            <div className={styles.inputGroup}>
              <label htmlFor="password">Password</label>
              <div className={styles.passwordWrapper}>
                <input id="password" name="password" type={showPassword ? "text" : "password"} placeholder="Create a password"
                  value={password} onChange={e => { setPassword(e.target.value); setErrors(previous => ({ ...previous, password: "", confirmPassword: "" })); setMessage(""); }}
                  autoComplete="new-password" required minLength={8} aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-hint password-error" : "password-hint"} />
                <button type="button" className={styles.passwordToggle} onClick={() => setShowPassword(previous => !previous)}
                  aria-controls="password" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
              </div>
              <p className={styles.hint} id="password-hint">Password must be at least 8 characters.</p>
              {errors.password && <p id="password-error" className={styles.fieldError} role="alert">{errors.password}</p>}
            </div>
            <div className={styles.inputGroup}>
              <label htmlFor="confirmPassword">Confirm password</label>
              <div className={styles.passwordWrapper}>
                <input id="confirmPassword" name="confirmPassword" type={showConfirm ? "text" : "password"} placeholder="Confirm your password"
                  value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setErrors(previous => ({ ...previous, confirmPassword: "" })); setMessage(""); }}
                  autoComplete="new-password" required aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? "confirm-error" : undefined} />
                <button type="button" className={styles.passwordToggle} onClick={() => setShowConfirm(previous => !previous)}
                  aria-controls="confirmPassword" aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}>{showConfirm ? "Hide" : "Show"}</button>
              </div>
              {errors.confirmPassword && <p id="confirm-error" className={styles.fieldError} role="alert">{errors.confirmPassword}</p>}
            </div>
            {/* <button type="submit" className={styles.primary}>Validate registration form</button> */}
            <button type="submit" className={styles.primary} disabled={loading}> {loading ? "Creating account..." : "Create account"} </button>
            {message && <p className={styles.message} role="status">{message}</p>}
          </form>

          <p className={styles.switchText}>Already have an account? <Link href="/login">Log in</Link></p>
        </div>
      </section>
    </main>
  );
}
