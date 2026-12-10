import { useMemo, useState } from "react";
import { ArrowSquareOut } from "@phosphor-icons/react";

import TelegramIcon from "../components/TelegramIcon/TelegramIcon";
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

/** One row in a resource list. Shared by the pinned block and the groups. */
function ResourceRow({ item }: { item: Resource }) {
  // The mark follows the destination, not the category: any Telegram link gets
  // it, so a channel added later cannot arrive without one.
  const telegram = hostOf(item.url) === "t.me";

  return (
    <li className="resources-item">
      <a
        className="resources-link"
        href={item.url}
        target="_blank"
        rel="noreferrer noopener"
      >
        {telegram ? (
          <TelegramIcon size={15} className="resources-icon" />
        ) : null}

        <span className="resources-title">{item.title}</span>

        <span className="resources-meta">
          {item.tag ? <span className="resources-tag">{item.tag}</span> : null}
          <span className="resources-host">
            {hostOf(item.url)}
            <ArrowSquareOut size={12} aria-hidden="true" />
          </span>
        </span>
      </a>
    </li>
  );
}

export default function Resources() {
  const [filter, setFilter] = useState<"all" | ResourceKind>("all");

  // The pinned group is a fixture, not a category: it is split off before the
  // filters run, so it is never counted, never filtered out and never
  // duplicated at the bottom of the page.
  const pinned = useMemo(
    () => resourceGroups.filter((group) => group.pinned),
    []
  );

  const catalogue = useMemo(
    () => resourceGroups.filter((group) => !group.pinned),
    []
  );

  const groups = useMemo(() => {
    if (filter === "all") return catalogue;

    return catalogue
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.kind === filter),
      }))
      .filter((group) => group.items.length > 0);
  }, [filter, catalogue]);

  const counts = useMemo(() => {
    const map = new Map<"all" | ResourceKind, number>([
      ["all", catalogue.reduce((sum, group) => sum + group.items.length, 0)],
    ]);

    for (const kind of RESOURCE_KINDS) {
      map.set(
        kind.value,
        catalogue.reduce(
          (sum, group) =>
            sum + group.items.filter((item) => item.kind === kind.value).length,
          0
        )
      );
    }

    return map;
  }, [catalogue]);

  return (
    <div className="app-page resources-page">
      <header className="app-page-head">
        <h1>Ресурсы</h1>
      </header>

      {/* Pinned above the filters: it is the project's own channel, not a
          study category, so it does not move, filter away or get counted. */}
      {pinned.map((group) => (
        <section className="resources-group resources-group--pinned" key={group.id}>
          <div className="resources-group-head">
            <h2>{group.title}</h2>
          </div>

          <ul className="resources-list resources-list--pinned">
            {group.items.map((item) => (
              <ResourceRow key={item.url} item={item} />
            ))}
          </ul>
        </section>
      ))}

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
            <span>{group.items.length}</span>
          </div>

          <ul className="resources-list">
            {group.items.map((item) => (
              <ResourceRow key={item.url} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
