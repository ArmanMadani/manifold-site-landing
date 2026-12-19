"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import BrandMark from "./BrandMark";
import LiquidGlass from "./LiquidGlass";

const LINKS = [
  // Product and About are sections of the home page, not pages of their own:
  // the walkthrough, and Outcomes through About us
  { href: "/#product", label: "Product" },
  { href: "/#about", label: "About" },
  { href: "/research", label: "Research" },
  { href: "/contact", label: "Contact" },
];

// The call to action at the pill's end, with a notification-style red dot
const DEMO = "/demo";

// Set once someone has been to the demo page; bump the version to show the
// dot to everyone again
const DOT_SEEN = "demo-dot-v1";

const activeIndex = (path) =>
  LINKS.findIndex(({ href }) => path === href || path.startsWith(`${href}/`));

// Floating pill nav. A white tab sits behind the current page's link and
// slides to the new one on navigation (hidden on pages outside the nav).
export default function SiteNav() {
  const pathname = usePathname();
  // On the home page, the link for the section in view is current
  const [section, setSection] = useState(null);
  const active =
    pathname === "/" ? LINKS.findIndex((l) => section && l.href === `/#${section}`) : activeIndex(pathname);
  const onDemo = pathname === DEMO;
  const navRef = useRef(null);
  const linkRefs = useRef([]);
  const prevActive = useRef(null);
  const [tab, setTab] = useState({ x: 0, w: 0, visible: false, slide: false });
  // Off until mounted: the server can't see localStorage, and adding the dot
  // late beats flashing it for people who have already dismissed it
  const [showDot, setShowDot] = useState(false);
  // On the home screen the nav sits over the ocean: white text until the
  // page scrolls onto paper
  const [overOcean, setOverOcean] = useState(pathname === "/");

  useEffect(() => {
    if (pathname !== "/") {
      setOverOcean(false);
      setSection(null);
      return;
    }
    const update = () => {
      setOverOcean(window.scrollY < window.innerHeight * 0.3);
      // the last section whose top has passed the middle of the screen
      let current = null;
      for (const id of ["product", "about"]) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.5) current = id;
      }
      setSection(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  useEffect(() => {
    let seen = false;
    try {
      if (onDemo) localStorage.setItem(DOT_SEEN, "1");
      seen = localStorage.getItem(DOT_SEEN) === "1";
    } catch {}
    setShowDot(!seen);
  }, [onDemo]);

  const measure = (index, slide) => {
    const el = linkRefs.current[index];
    if (!el) return setTab((t) => ({ ...t, visible: false, slide: false }));
    setTab({ x: el.offsetLeft, w: el.offsetWidth, visible: true, slide });
  };

  useLayoutEffect(() => {
    // Slide only when moving between two nav pages; arriving from a page with
    // no tab (or on first load), the tab appears in place.
    const from = prevActive.current;
    measure(active, from !== null && from >= 0 && active >= 0);
    prevActive.current = active;
  }, [active]);

  // Re-measure without animating when link widths change (font load, resize).
  // Lives in its own effect: an observer fires once on observe(), which would
  // otherwise cancel the slide on every navigation.
  useEffect(() => {
    let first = true;
    const ro = new ResizeObserver(() => {
      if (first) return void (first = false);
      measure(prevActive.current, false);
    });
    linkRefs.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, []);

  // Publish the pill's width so the home footer can align to it
  useEffect(() => {
    const el = navRef.current;
    const ro = new ResizeObserver(() =>
      document.documentElement.style.setProperty("--nav-w", `${el.offsetWidth}px`)
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header className="nav-wrap">
      <LiquidGlass id="nav-glass" targetRef={navRef} radius={14} />
      <nav
        ref={navRef}
        className="nav"
        aria-label="Main"
        data-tone={overOcean ? "ocean" : undefined}
      >
        <Link
          href="/"
          className="nav__home"
          aria-label="Manifold Research home"
          aria-current={pathname === "/" ? "page" : undefined}
        >
          <BrandMark className="nav__mark" />
        </Link>
        <div className="nav__links">
          <span
            aria-hidden="true"
            className="nav__tab"
            data-visible={tab.visible}
            data-slide={tab.slide}
            style={{ "--x": `${tab.x}px`, "--w": `${tab.w}px` }}
          />
          {LINKS.map(({ href, label }, i) => (
            <Link
              key={href}
              href={href}
              ref={(el) => (linkRefs.current[i] = el)}
              className="nav__link"
              aria-current={i === active ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </div>
        <Link
          href={DEMO}
          className="nav__cta"
          aria-current={onDemo ? "page" : undefined}
        >
          <span className="nav__label">
            {/* phones show just "Demo" so the pill fits */}
            <span className="nav__cta-long">Book a </span>Demo
            {/* gone for good once the demo page has been visited */}
            {showDot && <span className="nav__dot" aria-hidden="true" />}
          </span>
        </Link>
      </nav>
    </header>
  );
}
