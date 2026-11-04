import { RELEASE } from "../../content/release";

import "./BetaRibbon.css";

/**
 * The release ribbon.
 *
 * Pinned to the very top of the viewport and visible on every route, signed in
 * or not — a beta label that disappears once you log in is the one place it is
 * least useful. It is a fixed strip rather than a flow element so a sticky
 * paper header or a modal never covers it.
 *
 * The Greek letter is the mark: `β` for beta, drawn as text so it inherits the
 * display face and needs no asset.
 */
export default function BetaRibbon() {
  return (
    <div className="beta-ribbon" role="status">
      <span className="beta-ribbon-mark" aria-hidden="true">
        {RELEASE.greek}
      </span>

      <span className="beta-ribbon-text">
        <span className="beta-ribbon-channel">{RELEASE.channel}</span>

        <span className="beta-ribbon-sep" aria-hidden="true">
          |
        </span>

        <span className="beta-ribbon-version">({RELEASE.version})</span>
      </span>
    </div>
  );
}
