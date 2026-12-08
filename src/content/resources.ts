import type { ResourceGroup } from "../types/resource";

import { OPRI_CHANNEL, OPRI_CHANNEL_LABEL } from "./links";

/**
 * The resource library.
 *
 * Curated by the course author, not by students: this file is the whole
 * editor. Add a link by adding an object; remove one by deleting it. Nothing
 * is stored per account.
 *
 * Group order is page order.
 */
export const resourceGroups: ResourceGroup[] = [
  {
    id: "official",
    title: "Официальные источники",
    items: [
      {
        title: "ВсОШ: английский язык",
        url: "https://vos.olympiada.ru",
        kind: "official",
      },
    ],
  },
  {
    id: "listening",
    title: "Аудирование",
    items: [
      {
        title: "BBC Learning English — 6 Minute English",
        url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
        kind: "listening",
        tag: "≈6 мин",
      },
      {
        title: "TED-Ed",
        url: "https://ed.ted.com",
        kind: "listening",
        tag: "≈5 мин",
      },
    ],
  },
  {
    id: "reading",
    title: "Чтение",
    items: [
      {
        title: "The Guardian — Long Read",
        url: "https://www.theguardian.com/news/series/the-long-read",
        kind: "reading",
        tag: "≈20 мин",
      },
      {
        title: "Aeon",
        url: "https://aeon.co",
        kind: "reading",
      },
    ],
  },
  {
    id: "writing",
    title: "Письмо",
    items: [
      {
        title: "Cambridge Write & Improve",
        url: "https://writeandimprove.com",
        kind: "writing",
      },
      {
        title: "Purdue OWL",
        url: "https://owl.purdue.edu",
        kind: "writing",
      },
    ],
  },
  {
    id: "language",
    title: "Язык в целом",
    items: [
      {
        title: "Cambridge Dictionary",
        url: "https://dictionary.cambridge.org",
        kind: "language",
      },
      {
        title: "British Council LearnEnglish",
        url: "https://learnenglish.britishcouncil.org",
        kind: "language",
      },
    ],
  },
  {
    id: "tools",
    title: "Инструменты",
    items: [
      {
        title: "Anki",
        url: "https://apps.ankiweb.net",
        kind: "tool",
      },
      {
        title: "YouGlish",
        url: "https://youglish.com",
        kind: "tool",
      },
    ],
  },
  {
    id: "community",
    title: "Канал проекта",
    pinned: true,
    items: [
      {
        title: OPRI_CHANNEL_LABEL,
        url: OPRI_CHANNEL,
        kind: "community",
        tag: "анонсы",
      },
    ],
  },
];
