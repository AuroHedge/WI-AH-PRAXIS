import React from "react";
import ReactDOM from "react-dom/client";

import Router from "./app/Router";

import "./design/tokens.css";
import "./design/fonts.css";
import "./design/typography.css";
import "./design/glass.css";
import "./design/stroke.css";
import "./design/motion.css";
import "./styles/globals.css";
import "./styles/page.css";
import "./lib/theme";
import "./lib/prefs";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router />
  </React.StrictMode>
);