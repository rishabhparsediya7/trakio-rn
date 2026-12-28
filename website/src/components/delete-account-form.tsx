"use client";

import { FormEvent, useState } from "react";

type Stage = "email" | "code" | "done";

export function DeleteAccountForm() {
  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const action = stage === "email" ? "send-code" : "confirm";
      const response = await fetch(`/api/account/delete/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stage === "email" ? { email } : { email, otp }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Please try again.");
      setMessage(result.message);
      setStage(stage === "email" ? "code" : "done");
    } catch (cause) {
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (stage === "done") {
    return <div className="form-success" role="status"><span aria-hidden="true">✓</span><h2>Account deleted</h2><p>{message}</p></div>;
  }

  return (
    <form className="deletion-form" onSubmit={submit}>
      <span className="form-step">STEP {stage === "email" ? "01" : "02"} OF 02</span>
      <h2>{stage === "email" ? "First, verify your email." : "Check your inbox."}</h2>
      <p>{stage === "email" ? "We’ll send a six digit code to the email on your Trakio account." : `Enter the code sent to ${email}. It expires after 10 minutes.`}</p>
      {stage === "email" ? (
        <div className="field"><label htmlFor="email">Account email</label><input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></div>
      ) : (
        <div className="field"><label htmlFor="otp">Six digit code</label><input id="otp" name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} placeholder="000000" required /></div>
      )}
      <button className={`button ${stage === "email" ? "button-primary" : "button-danger"}`} disabled={busy} type="submit">{busy ? "Please wait…" : stage === "email" ? "Email me a code →" : "Permanently delete account →"}</button>
      {stage === "code" && <button className="form-back" type="button" onClick={() => { setStage("email"); setOtp(""); setMessage(""); }}>Use a different email</button>}
      {message && <p className={`form-message ${error ? "form-error" : ""}`} role={error ? "alert" : "status"}>{message}</p>}
    </form>
  );
}
