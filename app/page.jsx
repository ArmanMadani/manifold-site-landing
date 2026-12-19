import HomeFooter from "./components/HomeFooter";
import Ocean from "./components/Ocean";
import Reveal from "./components/Reveal";
import ScrollFade from "./components/ScrollFade";
import SiteEnd from "./components/SiteEnd";
import Walkthrough from "./components/Walkthrough";

const WALKTHROUGH = {
  kicker: "Product walkthrough",
  title: "Unlock Data Led Growth",
  intro:
    "Our algorithms leverage your enterprise data to proactively identify the right message for the right user at the right time. We are full stack – raw data, insight, action, iteration. We are Data Led Growth for your product marketing stack.",
  steps: [
    {
      title: "Unify and Contextualize Data",
      body: "Manifold learns from each user’s prior behavior and creates user embeddings to capture non-linear relationships that traditional feature engineering and clustering techniques miss.",
    },
    {
      title: "Auto-segment and Score",
      body: "Our platform surfaces patterns, trends, and anomalies within your user graph – create custom segments, identify churn risk, and act on upsell/cross-sell opportunities.",
    },
    {
      title: "Autonomous Campaigns",
      body: "Our Agents work with your existing assets or proactively find new copy, creative, and send timing. Run them autonomously, with budget and core metrics kept in check, or have your marketers iterate on and approve each campaign.",
    },
    {
      title: "Experiment, Analyze, Learn, Repeat",
      body: "Manifold Agents implement contextual bandits, sequential A/B testing, and multivariate testing. They monitor and analyze each campaign, report on engagement, then iterate on what worked best.",
    },
    {
      title: "Always in Control",
      body: "Our platform puts you in control of which agentic campaigns go live, desired cost of customer acquisition, and how much autonomy your agents get. You decide when to approve and when to let them run.",
    },
  ],
};

// figure: the number pulled out large; text: up to two lines under it
const OUTCOMES = {
  kicker: "Outcomes",
  title: "Remarkable Alignment to Your Revenue Goals",
  items: [
    // outcome-based pricing vs. a platform fee plus usage
    {
      figure: "40%",
      text: "We get Paid per Outcome - 40% cheaper on average compared to fee + token pricing",
    },
    // the widely cited 5–25× gap between acquisition and retention cost
    {
      figure: "5×",
      text: "Losing Existing Customers is 5× More Expensive Than Acquiring New Ones",
    },
    { figure: "10 hrs", text: "Manifold Saves PMM and GTM Teams 10 Hours per Week" },
  ],
};

const ABOUT = {
  kicker: "About us",
  title: "Creative Technologists Obsessed with Growth",
  text: "We are a team of scrappy creative technologists and experimentation experts passionate about helping your GTM team get more from your latent data. We’ve worked at and with top companies in Silicon Valley:",
};

// Shown in one muted tone; each height is set by eye so the marks read as
// the same size
const LOGOS = [
  { src: "/logos/affirm.svg", name: "Affirm", h: 36 },
  { src: "/logos/plaid.svg", name: "Plaid", h: 34 },
  { name: "California Office of Data and Innovation", odi: true },
  { src: "/logos/uber.svg", name: "Uber", h: 25 },
  { src: "/logos/fti-consulting.svg", name: "FTI Consulting", h: 28 },
  { src: "/logos/meta.svg", name: "Meta", h: 22 },
  { src: "/logos/buzzfeed.svg", name: "BuzzFeed", h: 19 },
];

function LogoSet({ hidden }) {
  return (
    <ul className="logos__set" aria-hidden={hidden || undefined}>
      {LOGOS.map((logo) => (
        <li key={logo.name} className="logos__item">
          {logo.odi ? (
            // The office has no graphic logo: the state's CA mark plus its
            // name, as on innovation.ca.gov
            <span className="logos__odi">
              <img src="/logos/california.svg" alt="" height={24} />
              <span>
                {hidden ? null : <span className="sr-only">California </span>}
                Office of Data
                <br />
                and Innovation
              </span>
            </span>
          ) : (
            <img src={logo.src} alt={hidden ? "" : logo.name} style={{ height: logo.h }} />
          )}
        </li>
      ))}
    </ul>
  );
}

function SectionHead({ kicker, title, children }) {
  return (
    <Reveal className="section__head">
      <p className="section__kicker">{kicker}</p>
      {title && <h2 className="section__title">{title}</h2>}
      {children}
    </Reveal>
  );
}

export default function Home() {
  return (
    <>
      {/* Opening screen: name and tagline over the background video; the
          animations fade on scroll */}
      {/* The ocean fills the screen behind the opening and fades out as the
          sections below come up */}
      <ScrollFade className="ocean-layer" distance={0.6}>
        <Ocean />
      </ScrollFade>
      <section className="hero">
        <div className="hero__center">
          <h1 className="hero__title">Manifold Labs</h1>
          <p className="hero__tagline">
            Remarkably intelligent agents that prevent churn and increase conversion.
          </p>
        </div>
        <ScrollFade className="hero__bar">
          <HomeFooter />
        </ScrollFade>
      </section>

      {/* Everything under the opening screen is one snap area, so scrolling
          within it is free all the way to the closing row */}
      <div className="home-sections">
        <section className="section section--walk" id="product" aria-labelledby="walk-title">
          <SectionHead kicker={WALKTHROUGH.kicker}>
            <h2 className="section__title" id="walk-title">
              {WALKTHROUGH.title}
            </h2>
            <p className="section__intro">{WALKTHROUGH.intro}</p>
          </SectionHead>
          <Walkthrough steps={WALKTHROUGH.steps} />
        </section>

        <section className="section section--outcomes" id="about">
          <SectionHead kicker={OUTCOMES.kicker} title={OUTCOMES.title} />
          <ul className="outcomes">
            {OUTCOMES.items.map((item, i) => (
              <Reveal
                as="li"
                key={item.figure}
                className="outcome"
                style={{ transitionDelay: `${i * 90}ms` }}
              >
                <p className="outcome__figure">{item.figure}</p>
                <p className="outcome__text">{item.text}</p>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="section section--about">
          <SectionHead kicker={ABOUT.kicker} title={ABOUT.title}>
            <p className="section__intro">{ABOUT.text}</p>
          </SectionHead>
          <div className="logos" role="region" aria-label="Companies we’ve worked at and with">
            <div className="logos__track">
              <LogoSet />
              <LogoSet hidden />
            </div>
          </div>
        </section>

        <SiteEnd />
      </div>
    </>
  );
}
