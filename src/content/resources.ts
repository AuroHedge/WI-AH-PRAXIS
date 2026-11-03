import type { ResourceGroup } from "../types/resource";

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
      },
      {
        title: "TED-Ed",
        url: "https://ed.ted.com",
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
      },
      {
        title: "Aeon",
        url: "https://aeon.co",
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
      },
      {
        title: "Purdue OWL",
        url: "https://owl.purdue.edu",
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
      },
      {
        title: "British Council LearnEnglish",
        url: "https://learnenglish.britishcouncil.org",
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
      },
      {
        title: "YouGlish",
        url: "https://youglish.com",
      },
    ],
  },
];
