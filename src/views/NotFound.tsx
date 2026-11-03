import { Link } from "react-router-dom";

import "./NotFound.css";

export default function NotFound() {
  return (
    <div className="not-found">
      <div className="not-found-card glass">
        <span className="not-found-code">404</span>

        <p className="not-found-quote">ЦПМК пока такое не придумал.</p>

        <div className="not-found-actions">
          <Link className="nf-btn nf-btn--primary" to="/dashboard">
            На главную
          </Link>

          <Link className="nf-btn" to="/papers">
            К заданиям
          </Link>
        </div>
      </div>
    </div>
  );
}
