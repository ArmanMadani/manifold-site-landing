import MatrixMorph from "./MatrixMorph";
import BridgeDecode from "./BridgeDecode";
import EconMorph from "./EconMorph";

// Bottom of the opening screen: the three animations, in a group exactly as
// wide as the nav pill above, so their outer edges line up with the pill's.
export default function HomeFooter() {
  return (
    <div className="footer footer--hero">
      <div className="footer__middle">
        <MatrixMorph className="footer__aside footer__matrix" />
        <BridgeDecode
          className="footer__aside"
          text={"made with ♥︎ in SF"}
          label="Made with love in San Francisco"
        />
        <EconMorph className="footer__aside footer__econ" />
      </div>
    </div>
  );
}
