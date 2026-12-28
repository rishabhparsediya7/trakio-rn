import { StructuredData } from "@/components/structured-data";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata = pageMetadata("/terms");

export default function TermsPage() {
  return (
    <LegalPage label="THE GROUND RULES" title="Terms & Conditions" updated="December 26, 2026" intro="These terms explain how Trakio works and what to expect when you use the app and website.">
      <StructuredData path="/terms" />
      <section><h2>1. Using Trakio</h2><p>By creating an account or using Trakio, you agree to these terms and our <Link href="/privacy">Privacy Policy</Link>. If you do not agree, please do not use the service. You must be able to enter a binding agreement under the laws that apply to you and provide accurate account information.</p></section>
      <section><h2>2. What the service does</h2><p>Trakio helps you record expenses, divide costs with other people, track balances, and view your own spending. A balance or settlement shown in the app is a record based on information users enter. Trakio does not hold funds, send payments, verify that a payment occurred, or provide banking, tax, investment, or other financial advice. Check important amounts with the people involved.</p></section>
      <section><h2>3. Your account</h2><p>You are responsible for keeping your account and sign-in details secure and for activity through your account. Tell us promptly at <a href={`mailto:${site.email}`}>{site.email}</a> if you think someone has accessed it without permission. You can delete your account through Profile → Delete account in the app or through our <Link href="/delete-account">web deletion page</Link>.</p></section>
      <section><h2>4. Shared information and conduct</h2><p>Only add expenses, invitations, and messages you are entitled to share. Information entered into a split, group, or conversation may be visible to the other people involved. Do not use Trakio to harass, mislead, impersonate, spam, or violate another person&apos;s rights. Do not attempt to disrupt the service or access information that is not yours. We may restrict access to protect users and the service.</p></section>
      <section><h2>5. Accuracy and availability</h2><p>We work to keep calculations and records reliable, but they depend on the details users provide. You should review splits and balances before relying on them. Features may change or be temporarily unavailable while we maintain or improve Trakio. We may correct errors and update the service.</p></section>
      <section><h2>6. Content and ownership</h2><p>You retain rights to the information and content you provide. You give Trakio permission to host, process, display, and share it as needed to operate the features you use, including showing shared records to the people involved. Trakio&apos;s design, branding, and software remain the property of their respective owners. Do not copy or misuse them.</p></section>
      <section><h2>7. Ending your use</h2><p>You may stop using Trakio at any time. Account deletion removes personal information as described in our <Link href="/privacy#deletion">Privacy Policy</Link>. Shared history can remain for other participants with your identity shown as “Deleted user.” We may suspend an account that violates these terms or creates a security risk.</p></section>
      <section><h2>8. Responsibility and limits</h2><p>To the extent allowed by applicable law, Trakio is provided without a guarantee of uninterrupted or error-free operation. We are not responsible for disagreements between users about expenses or for payments made outside the service. Nothing in these terms limits rights that cannot legally be limited.</p></section>
      <section><h2>9. Updates and contact</h2><p>We may update these terms when the service or applicable requirements change. The date above shows the current version. Continued use after an update means you accept the revised terms where permitted by law. Questions can be sent to <a href={`mailto:${site.email}`}>{site.email}</a>.</p></section>
    </LegalPage>
  );
}
