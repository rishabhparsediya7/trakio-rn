import { StructuredData } from "@/components/structured-data";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata = pageMetadata("/");

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <span aria-hidden="true">{diagonal ? "↗" : "→"}</span>;
}

function AppPreview() {
  return (
    <div className="preview-scene" aria-label="Illustration of the Trakio app showing balances and spending">
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="float-note note-top"><span className="note-spark">✳</span> everyone&apos;s share, sorted.</div>
      <div className="phone-shell">
        <div className="phone-screen">
          <div className="phone-status"><span>9:41</span><span>●●● ▰</span></div>
          <div className="phone-greeting"><span>Good morning, Alex</span><span className="phone-avatar">A</span></div>
          <div className="phone-title">Your money,<br />all together.</div>
          <div className="balance-card">
            <div className="balance-card-top"><span>Overall balance</span><span className="balance-menu">•••</span></div>
            <strong>₹ 2,450<span>.00</span></strong>
            <div className="balance-caption"><span className="tiny-glow" /> You are owed overall</div>
            <div className="balance-people">
              <span className="cookie cookie-peach">SJ</span>
              <span className="cookie cookie-lilac">RK</span>
              <span className="cookie cookie-mint">M</span>
              <span className="people-label">3 people</span>
            </div>
          </div>
          <div className="phone-section-head"><strong>My money</strong><span>This month ↗</span></div>
          <div className="spending-card">
            <div className="spending-icon">✺</div>
            <div><small>You&apos;ve spent</small><strong>₹ 12,840</strong></div>
            <span className="spending-chart" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
          </div>
          <div className="phone-section-head activity"><strong>Recent activity</strong><span>See all</span></div>
          <div className="activity-row"><span className="row-icon">☕</span><span><strong>Weekend coffee</strong><small>Split with Sam + 2</small></span><b>₹ 320</b></div>
          <div className="phone-tabs"><span>⌂<small>Home</small></span><span>◫<small>Groups</small></span><span className="tab-plus">+</span><span>◉<small>Activity</small></span><span>♙<small>You</small></span></div>
        </div>
      </div>
      <div className="float-note note-bottom"><span className="note-check">✓</span><span><strong>Rent is settled</strong><small>One less thing to think about.</small></span></div>
    </div>
  );
}

const features = [
  {
    number: "01",
    className: "feature-blue",
    icon: "↗",
    title: "Split without the spreadsheet.",
    copy: "Dinner, rent, trips, and everything between. Add it once, choose who was there, and let Trakio work out the shares.",
  },
  {
    number: "02",
    className: "feature-mint",
    icon: "◎",
    title: "Know where everyone stands.",
    copy: "See who owes whom across friends and groups. Settle up with a clear record of what changed.",
  },
  {
    number: "03",
    className: "feature-lilac",
    icon: "✳",
    title: "Your spending, in focus.",
    copy: "Your share of every split flows into My money, alongside your personal expenses and monthly budgets.",
  },
];

export default function Home() {
  return (
    <main id="main">
      <StructuredData path="/" />
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-star">✳</span> SPLIT EXPENSES. TRACK YOUR MONEY.</div>
            <h1>Split together.<br /><em>See the whole</em><br />picture<span className="hero-period">.</span></h1>
            <p>Shared plans shouldn&apos;t mean scattered numbers. Split expenses with your people, stay on top of balances, and see what you really spend.</p>
            <div className="hero-actions">
              <Link className="button button-primary" href="#features">Explore Trakio <Arrow /></Link>
              <a className="text-link" href={`mailto:${site.email}?subject=Trakio%20app`}>Get in touch <Arrow diagonal /></a>
            </div>
            <div className="hero-footnote"><span className="footnote-line" /> For shared moments and everyday money.</div>
          </div>
          <AppPreview />
        </div>
      </section>

      <section className="intro-strip" aria-label="Trakio at a glance">
        <div className="container strip-inner"><span>One place for</span><strong>splits <i>✳</i> balances <i>✳</i> your money</strong></div>
      </section>

      <section className="features-section" id="features">
        <div className="container">
          <div className="section-heading"><div><span className="section-kicker">WHY TRAKIO</span><h2>Less figuring out.<br /><span>More living.</span></h2></div><p>An expense splitting and personal spending app for shared meals, rent, and trips. Track what you owe, what you’re owed, and your own monthly budget.</p></div>
          <div className="feature-grid">{features.map((feature) => (
            <article className={`feature-card ${feature.className}`} key={feature.number}>
              <div className="feature-top"><span>{feature.number} / 03</span><span className="feature-icon" aria-hidden="true">{feature.icon}</span></div>
              <div><h3>{feature.title}</h3><p>{feature.copy}</p></div>
            </article>
          ))}</div>
        </div>
      </section>

      <section className="how-section">
        <div className="container how-grid">
          <div className="how-art" aria-hidden="true"><div className="how-circle circle-one"/><div className="how-circle circle-two"/><div className="how-circle circle-three"/><div className="how-card"><span>FRIDAY NIGHT</span><strong>Pizza &amp; a movie</strong><div><span>you</span><span>sam</span><span>maya</span></div><small>Split equally · everyone&apos;s in</small></div><div className="how-sticker">easy as<br /><strong>1, 2, 3.</strong></div></div>
          <div className="how-copy"><span className="section-kicker">THE EVERYDAY FLOW</span><h2>From “I&apos;ll get this”<br />to <em>all sorted.</em></h2><ol><li><span>01</span><div><strong>Add an expense</strong><p>Give it a name, amount, and the people involved.</p></div></li><li><span>02</span><div><strong>Pick how to split</strong><p>Equally, exact amounts, percentages, shares, or extras.</p></div></li><li><span>03</span><div><strong>Keep the whole picture</strong><p>Balances update, and your share joins your own spending.</p></div></li></ol></div>
        </div>
      </section>

      <section className="faq-section" aria-labelledby="faq-title">
        <div className="container">
          <div className="section-heading"><div><span className="section-kicker">A FEW THINGS TO KNOW</span><h2 id="faq-title">Sharing expenses,<br /><span>made clearer.</span></h2></div><p>How Trakio fits into everyday spending with friends, roommates, and groups.</p></div>
          <div className="faq-list">
            <details><summary>What is Trakio?</summary><p>Trakio is an expense splitting and personal expense tracking app. Record shared costs, see balances with friends and groups, and manage your own spending and monthly budgets in one place.</p></details>
            <details><summary>Can I split rent, meals, and trip expenses?</summary><p>Yes. Add the expense and the people involved, then split equally, by exact amounts, percentages, shares, or extras. Trakio keeps track of who owes whom.</p></details>
            <details><summary>How do shared expenses affect my personal spending?</summary><p>Your share of each split flows into My money alongside your personal expense entries, so you can see your own spending without counting everyone else’s share.</p></details>
            <details><summary>Does Trakio send money or process payments?</summary><p>Trakio records expenses, balances, and settlements. It does not hold funds or move money between bank accounts. Payments happen outside the app.</p></details>
            <details><summary>How can I delete my account?</summary><p>Use Profile → Delete account in the app, or visit the <Link href="/delete-account">account deletion page</Link> to verify your email online. See the <Link href="/privacy#deletion">Privacy Policy</Link> for details about personal data and shared records.</p></details>
          </div>
        </div>
      </section>

      <section className="closing-section"><div className="container closing-inner"><div className="closing-doodle" aria-hidden="true">✳</div><span className="section-kicker">GOOD MONEY HABITS START HERE</span><h2>Make room for the moments.<br /><em>We&apos;ll keep track.</em></h2><p>Clear splits. Clear balances. A clearer view of your money.</p><Link className="button button-light" href="/privacy">How we handle your data <Arrow /></Link></div></section>
    </main>
  );
}
