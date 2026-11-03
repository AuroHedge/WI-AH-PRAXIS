import type { ResourceGroup } from "../types/resource";

/**
 * The resource library.
 *
 * Curated by the course author, not by students: this file is the whole
 * editor. Add a link by adding an object; remove one by deleting it. Nothing
 * is stored per account, so no migration or cleanup is needed.
 *
 * Rules that keep the page honest:
 *  - every link must be a stable, public http(s) address;
 *  - `note` says what you get from the link, not what the site is called;
 *  - group order matches the order of the exam itself: papers, then
 *    listening / reading / writing, then general language work, then tools.
 */
export const resourceGroups: ResourceGroup[] = [
  {
    id: "official",
    title: "Официальные источники",
    description:
      "Всё, что задаёт формат: задания, критерии и шкалы. Сходить сюда в первую очередь.",
    items: [
      {
        title: "ВсОШ: английский язык",
        url: "https://vos.olympiada.ru",
        kind: "official",
        note: "Задания, ключи и критерии прошлых лет по всем этапам.",
      },
    ],
  },
  {
    id: "listening",
    title: "Аудирование",
    description: "Акценты, темп и объём, которые встречаются на школьном этапе.",
    items: [
      {
        title: "BBC Learning English — 6 Minute English",
        url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
        kind: "listening",
        note: "Короткие диалоги в несколько акцентов, есть скрипт.",
        tag: "≈6 мин",
      },
      {
        title: "TED-Ed",
        url: "https://ed.ted.com",
        kind: "listening",
        note: "Британский и американский акцент, субтитры по желанию.",
      },
    ],
  },
  {
    id: "reading",
    title: "Чтение",
    description: "Тексты, после которых не хочется искать перевод каждого слова.",
    items: [
      {
        title: "The Guardian — Long Read",
        url: "https://www.theguardian.com/news/series/the-long-read",
        kind: "reading",
        note: "Длинные тексты с плотной лексикой — ближе всего к ВсОШ.",
      },
      {
        title: "Aeon",
        url: "https://aeon.co",
        kind: "reading",
        note: "Эссе на 1500–2500 слов, хорошая тренировка на понимание аргумента.",
      },
    ],
  },
  {
    id: "writing",
    title: "Письмо",
    description: "Разборы и примеры, по которым видно, за что снимают баллы.",
    items: [
      {
        title: "Cambridge Write & Improve",
        url: "https://writeandimprove.com",
        kind: "writing",
        note: "Черновик проверяется автоматически, видно, что именно хромает.",
      },
      {
        title: "Purdue OWL",
        url: "https://owl.purdue.edu",
        kind: "writing",
        note: "Справочник по структуре абзаца и связкам, без воды.",
      },
    ],
  },
  {
    id: "language",
    title: "Язык в целом",
    description: "Грамматика и лексика, которые нужны на всех четырёх разделах.",
    items: [
      {
        title: "Cambridge Dictionary",
        url: "https://dictionary.cambridge.org",
        kind: "language",
        note: "Уровни и примеры употребления, а не просто перевод.",
      },
      {
        title: "British Council LearnEnglish",
        url: "https://learnenglish.britishcouncil.org",
        kind: "language",
        note: "Грамматика по темам с упражнениями, уровень B2–C1.",
      },
    ],
  },
  {
    id: "tools",
    title: "Инструменты",
    description: "То, что ускоряет подготовку, когда формат уже понятен.",
    items: [
      {
        title: "Anki",
        url: "https://apps.ankiweb.net",
        kind: "tool",
        note: "Интервальные повторения для слов, которые не запоминаются.",
      },
      {
        title: "YouGlish",
        url: "https://youglish.com",
        kind: "tool",
        note: "Показывает слово в живой речи — слышно, как его произносят.",
      },
    ],
  },
];
