import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";

import { resourceGroups } from "../content/resources";
import { RESOURCE_KINDS } from "../types/resource";
import type { Resource, ResourceKind } from "../types/resource";

import "./Resources.css";

/** Host without `www.` — the row shows the domain, not the full URL. */
function hostOf(value: string) {
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return value;
  }
}

function kindLabel(kind: ResourceKind) {
  return RESOURCE_KINDS.find((entry) => entry.value === kind)?.label ?? "Другое";
}

export default function Resources() {
  const [filter, setFilter] = useState<"all" | ResourceKind>("all");

  const groups = useMemo(() => {
    if (filter === "all") return resourceGroups;

    return resourceGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.kind === filter),
      }))
      .filter((group) => group.items.length > 0);
  }, [filter]);

  const counts = useMemo(() => {
    const map = new Map<"all" | ResourceKind, number>([
      ["all", resourceGroups.reduce((sum, group) => sum + group.items.length, 0)],
    ]);

    for (const kind of RESOURCE_KINDS) {
      map.set(
        kind.value,
        resourceGroups.reduce(
          (sum, group) =>
            sum + group.items.filter((item) => item.kind === kind.value).length,
          0
        )
      );
    }

    return map;
  }, []);

  return (
    <div className="app-page resources-page">
      <header className="app-page-head">
        <h1>Ресурсы</h1>
        <div className="app-page-meta">подборка к варианту</div>
      </header>

      <div className="resources-filters" role="group" aria-label="Фильтр">
        {(["all", ...RESOURCE_KINDS.map((kind) => kind.value)] as Array<
          "all" | ResourceKind
        >).map((value) => {
          const count = counts.get(value) ?? 0;

          // A category with nothing in it is a dead end; hide it entirely.
          if (value !== "all" && count === 0) return null;

          return (
            <button
              key={value}
              type="button"
              className={`resources-chip${filter === value ? " is-active" : ""}`}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {value === "all" ? "Все" : kindLabel(value)}
              <span>{count}</span>
            </button>
          );
        })}
      </div>

      {groups.map((group) => (
        <section className="resources-group" key={group.id}>
          <div className="resources-group-head">
            <h2>{group.title}</h2>
            <p>{group.description}</p>
          </div>

          <ul className="resources-list">
            {group.items.map((item) => (
              <ResourceRow key={item.url + item.title} item={item} />
            ))}
          </ul>
        </section>
      ))}

      <p className="resources-foot">
        Подборку ведёт автор курса. Если ссылка отвалилась — напишите, её заменят.
      </p>
    </div>
  );
}

function ResourceRow({ item }: { item: Resource }) {
  return (
    <li className="resources-item">
      <a
        className="resources-main"
        href={item.url}
        target="_blank"
        rel="noreferrer noopener"
      >
        <span className="resources-kind">{kindLabel(item.kind)}</span>

        <span className="resources-title">{item.title}</span>

        <span className="resources-meta">
          {hostOf(item.url)}
          <ExternalLink size={12} aria-hidden="true" />
        </span>

        {item.note ? <span className="resources-note">{item.note}</span> : null}

        {item.tag ? <span className="resources-tag">{item.tag}</span> : null}
      </a>
    </li>
  );
}
