import { ExternalLink } from "lucide-react";

import { resourceGroups } from "../content/resources";

import "./Resources.css";

/** Host without `www.` — the row shows the domain, not the full URL. */
function hostOf(value: string) {
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return value;
  }
}

export default function Resources() {
  return (
    <div className="app-page resources-page">
      <header className="app-page-head">
        <h1>Ресурсы</h1>
      </header>

      {resourceGroups.map((group) => (
        <section className="resources-group" key={group.id}>
          <div className="resources-group-head">
            <h2>{group.title}</h2>
            <span>{group.items.length}</span>
          </div>

          <ul className="resources-list">
            {group.items.map((item) => (
              <li className="resources-item" key={item.url}>
                <a
                  className="resources-link"
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <span className="resources-title">{item.title}</span>
                  <span className="resources-host">
                    {hostOf(item.url)}
                    <ExternalLink size={12} aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
