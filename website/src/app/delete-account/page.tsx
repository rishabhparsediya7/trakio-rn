import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountForm } from "@/components/delete-account-form";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Delete account",
  description: "Delete your Trakio account in the app or by verifying your email on the web.",
  alternates: { canonical: "/delete-account" },
};

export default function DeleteAccountPage() {
  return (
    <main id="main" className="delete-main">
      <div className="container delete-grid">
        <div className="delete-copy"><Link className="back-link" href="/">← Back to home</Link><span className="section-kicker">YOUR ACCOUNT, YOUR CHOICE</span><h1>Delete your<br />Trakio account<span className="hero-period">.</span></h1><p className="delete-lead">You can delete your account in the app under <strong>Profile → Delete account</strong>. If you no longer have the app, verify your email here and we&apos;ll delete it.</p><div className="delete-info"><div><span className="info-icon info-gone">−</span><div><h2>What we delete</h2><p>Your name, email, phone number, photo, password, sessions, notifications, friend connections, personal expenses, and budgets.</p></div></div><div><span className="info-icon info-stays">↗</span><div><h2>What remains for others</h2><p>Shared splits, payments, groups, and messages stay in other people&apos;s history so their balances still make sense. Your identity appears as “Deleted user.” There is no scheduled expiry for those shared records.</p></div></div></div><p className="delete-small">Deletion is permanent. Read the <Link href="/privacy#deletion">Privacy Policy</Link> for more detail, or contact <a href={`mailto:${site.email}`}>{site.email}</a> for help.</p></div>
        <div className="form-wrap"><DeleteAccountForm /></div>
      </div>
    </main>
  );
}
