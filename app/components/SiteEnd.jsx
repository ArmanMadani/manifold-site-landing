import Copyright from "./Copyright";

// Closing row at the foot of the home page: name and tagline, and the copyright.
export default function SiteEnd() {
  return (
    <footer className="footer footer--end">
      <div className="footer__brand">
        <p className="footer__name">Manifold Research</p>
        <p className="footer__tagline">We research frontier technology’s social impacts</p>
      </div>
      <Copyright className="footer__aside" />
    </footer>
  );
}
