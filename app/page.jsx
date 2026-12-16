import Link from "next/link";
import HomeFooter from "./components/HomeFooter";
import Ocean from "./components/Ocean";
import ScrollFade from "./components/ScrollFade";
import SiteEnd from "./components/SiteEnd";

// The About essay. A paragraph's [n] marks footnote n.
const ABOUT = {
  title: "About Manifold",
  byline: "Arman Madani · January 2027",
  sections: [
    {
      heading: "A Fascination with Hard Problems",
      blocks: [
        "Measuring the social and economic impacts of frontier technologies[1] is an inherently hard problem. Manifold Research is comprised of individuals of wide-ranging backgrounds who are keenly fascinated – obsessed, even – by the interdisciplinary challenges that problem entails. We believe in taking a holistic approach in tackling these challenges so we may:",
        [
          "Identify overlooked domains",
          "Collect latent datasets",
          "Publish timely research",
          "Recommend policy actions",
        ],
      ],
    },
    {
      heading: "Relationship to Safety Research",
      blocks: [
        "Our research may broadly be bucketed into the “AI Safety” category. We hope to contribute to this domain by focusing on more immediate outcomes related to the nature of and relationship to labor, property rights, industrial organization, and innovation policy[2].",
      ],
    },
    {
      heading: "TL;DR",
      blocks: [
        "We are an independent social impacts research organization obsessed with hard problems.",
      ],
    },
  ],
  footnotes: [
    "Currently, AI",
    "The basket of policies set by state and federal lawmakers related to trade, competition, R&D, incentives, and market structure.",
  ],
};

// Text with [n] markers turned into superscript links to footnote n
function withNotes(text) {
  return text.split(/\[(\d+)\]/).map((part, i) =>
    i % 2 === 0 ? (
      part
    ) : (
      <sup key={i} className="essay__ref" id={`ref-${part}`}>
        <a href={`#note-${part}`} aria-label={`Note ${part}`}>
          {part}
        </a>
      </sup>
    )
  );
}

export default function Home() {
  return (
    <>
      {/* Opening screen: name and tagline over the background video; the
          animations fade on scroll */}
      {/* The ocean fills the screen behind the opening and fades out as the
          essay comes up */}
      <ScrollFade className="ocean-layer" distance={0.6}>
        <Ocean />
      </ScrollFade>
      <section className="hero">
        <div className="hero__center">
          <h1 className="hero__title">Manifold Research</h1>
          <p className="hero__tagline">
            We collect data, analyze policy, and publish research on AI’s
            socioeconomic impacts.
          </p>
        </div>
        <ScrollFade className="hero__bar">
          <HomeFooter />
        </ScrollFade>
      </section>

      {/* The essay and closing row form one snap area, so scrolling within
          it is free all the way to the end */}
      <div className="essay-wrap" id="about">
        <article className="essay">
          <header className="essay__head">
            <h2 className="essay__title">{ABOUT.title}</h2>
            <p className="essay__byline">{ABOUT.byline}</p>
          </header>

          {ABOUT.sections.map((section) => (
            <section key={section.heading}>
              <h3>{section.heading}</h3>
              {section.blocks.map((block, i) =>
                Array.isArray(block) ? (
                  <ol key={i} className="essay__list">
                    {block.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                ) : (
                  <p key={i}>{withNotes(block)}</p>
                )
              )}
            </section>
          ))}

          <p className="essay__follow">
            <Link href="/subscribe">Follow along!</Link>
          </p>

          <ol className="essay__notes">
            {ABOUT.footnotes.map((note, i) => (
              <li key={i} id={`note-${i + 1}`}>
                {note}{" "}
                <a href={`#ref-${i + 1}`} aria-label="Back to text">
                  ↩
                </a>
              </li>
            ))}
          </ol>
        </article>
        <SiteEnd />
      </div>
    </>
  );
}
