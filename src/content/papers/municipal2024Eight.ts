import type { Paper } from "../../types/paper";

import {
  choices,
  intro,
  matching,
  table,
} from "./authoring";

/**
 * The chewing gum passage is the material for every Reading task, so it is
 * written once and shared. Paragraph letters are part of the text: two tasks
 * ask the student to name the paragraph.
 */
const CHEWING_GUM = `# The History of Chewing Gum

A Do you like chewing gum? Millions of people around the world do. It's difficult to imagine a place where people don't chew gum. Chewing gum has been taken up the highest mountain peaks, deep down into the ocean, and even into space.

B Chewing gum has been around for a very long time. The ancient Greeks were chewing gum as early as A.D. 50. They chewed sap from the mastic tree. In Central America, the Mayans chewed chicle, the sap of the sapodilla tree. When the Pilgrims came to North America, Native Americans gave them the sap of spruce trees to chew.

C In 1848, John Curtis of Maine made the first chewing gum for sale. The gum sold so well that Curtis built the world's first gum factory and hired 200 workers. In 1906, Frank Fleer came up with the idea of bubble gum. He called his gum “Blibber-Blubber”, but it never went to market because it was so sticky that if it got on the skin, a person had to scrub it with turpentine or paint thinner to remove it.

D In 1928, the first successful bubble gum, Dubble Bubble, was invented by an accountant named Walter Diemer. He worked for a chewing gum company in Philadelphia. While experimenting with different gum recipes in his spare time, Diemer stumbled upon a formula that produced a less sticky, more elastic gum that could be easily blown into bubbles. As he watched the first bubble gum batch being made, he realized that it had no colour. He grabbed the only colouring they had at the factory – pink. The gum became so popular that most bubble gum today is still pink.

E Let's take a look at how gum is made. There must be a base to make the gum sticky. This base is usually a combination of natural and synthetic products. The natural base is made from latex. Latex is the sap that flows in certain trees found in the rainforest. First, the ingredients for the base are mixed together. They are heated to a high temperature and a thick syrup is formed. The syrup is poured into a giant mixer that can hold up to a ton of ingredients. Natural or sugar-free sweeteners are added to make the gum sweet and moist. Then flavourings are added according to the recipe being used.

F When the gum comes out of the mixers, it looks like bread dough. It is put aside to cool. From there it goes to machines that knead it. Then, for regular gum, the mixture is rolled into sheets and cut into sticks, while bubble gum is shaped into balls. Once shaped, the gum is wrapped and sent to stores.`;

/**
 * Муниципальный этап ВсОШ 2024–2025, 7–8 классы.
 *
 * The short paper: 82 points, 90 minutes, no Writing. Listening is a single
 * TRUE / FALSE / NOT STATED task over one tour recording, and Use of English is
 * single-word answers throughout rather than a transformation set.
 *
 * The listening recording is not shipped yet, so the task points at
 * `municipal-2024-7-8/listening-1`.
 */
const municipal2024Eight: Paper = {
  id: "municipal-2024-7-8",

  title: "Муниципальный этап ВсОШ",

  year: 2024,

  level: "7–8 классы",

  duration: 90,

  taskPdf: true,

  sections: [
    /* ---------------------------------------------------------------- */
    /* LISTENING                                                         */
    /* ---------------------------------------------------------------- */
    {
      id: "listening",

      title: "Listening (10 min)",

      questions: [
        intro(
          "0",
          "Listening (10 min)",
          `You are now proceeding to the listening comprehension segment of the test.
The maximum recommended time of completion for this segment is 10 minutes.
You may earn up to 7 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        ...choices(
          {
            prefix: "1",
            task: "listening-1",
            title: "Task 1",
            audioFile: "municipal-2024-7-8/listening-1",
            instructions: `Listen to part of a city tour around Moscow and decide whether the following statements are TRUE, FALSE or NOT STATED according to the text you hear. You will hear the text twice.`,
          },
          [
            {
              stem: "“Blacksmith's Bridge” is a bad translation of “Кузнецкий Мост” because “blacksmith” does not mean “кузнец”.",
              options: ["True", "False", "Not Stated"],
              answer: 1,
            },
            {
              stem: "There is an underground river in Moscow.",
              options: ["True", "False", "Not Stated"],
              answer: 0,
            },
            {
              stem: "All Fabergé eggs are made of gold and diamonds.",
              options: ["True", "False", "Not Stated"],
              answer: 2,
            },
            {
              stem: "Carl Faberge lived in Moscow, in Kuznetsky Most street.",
              options: ["True", "False", "Not Stated"],
              answer: 1,
            },
            {
              stem: "The owner of the “Magasin Anglais” was French.",
              options: ["True", "False", "Not Stated"],
              answer: 1,
            },
            {
              stem: "When the tour guide says, “You are good!” to the tourist, she means that the tourist pays close attention to details.",
              options: ["True", "False", "Not Stated"],
              answer: 0,
            },
            {
              stem: "Houses in Kuznetsky Most didn't burn during Napoleon's invasion in 1812.",
              options: ["True", "False", "Not Stated"],
              answer: 0,
            },
          ]
        ),
      ],
    },

    /* ---------------------------------------------------------------- */
    /* READING                                                           */
    /* ---------------------------------------------------------------- */
    {
      id: "reading",

      title: "Reading (35 min)",

      questions: [
        intro(
          "0",
          "Reading (35 min)",
          `You are now proceeding to the reading comprehension segment of the test.
The maximum recommended time of completion for this segment is 35 minutes.
You may earn up to 30 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        /* Task 1 — match 12 words to definitions A–P */
        ...matching(
          {
            prefix: "1",
            task: "reading-1",
            title: "Task 1",
            instructions: `Guess the meaning of the following words from the text and match them to their definitions. There are 4 extra definitions that you shouldn't use.`,
            context: `# The History of Chewing Gum

${CHEWING_GUM.replace(/^# The History of Chewing Gum\n\n/, "")}

# Definitions:

A) a liquid chemical with a strong smell which is used for cleaning paint off brushes

B) to make something warmer or hotter than before

C) to find or discover something by chance or unexpectedly

D) to think of and make something that has never been made before

E) to repeatedly press a mixture for making bread with the hands and fingers

F) long, thin and sharp

G) to stand or walk on your knees

H) a person whose job it is to count and record financial transactions

I) to take something suddenly and quickly

J) made or covered with a substance that stays attached to any surface it touches

K) to trip and fall down

L) a mixture of flour, water and sometimes yeast, fat and sugar used to bake bread, pastry or biscuits

M) watery liquid in plants and trees

N) engineer

O) extra, free

P) to take something away from or off something`,
          },
          [
            { label: "sap", answer: "M" },
            { label: "sticky", answer: "J" },
            { label: "turpentine", answer: "A" },
            { label: "to remove", answer: "P" },
            { label: "to invent", answer: "D" },
            { label: "accountant", answer: "H" },
            { label: "spare", answer: "O" },
            { label: "to stumble upon", answer: "C" },
            { label: "to grab", answer: "I" },
            { label: "to heat", answer: "B" },
            { label: "dough", answer: "L" },
            { label: "to knead", answer: "E" },
          ]
        ),

        /* Task 2 — paragraph titles */
        ...table(
          {
            prefix: "2",
            task: "reading-2",
            title: "Task 2",
            instructions: `Choose the titles that would best suit each of the paragraphs. There is one title that you shouldn't use.`,
            context: `# The History of Chewing Gum

1. Fun Name, Bad Product
2. Ready to Go!
3. All Natural
4. The Best Companion
5. Step by Step
6. Sweet Surprises in Every Bite
7. From Experiment to Success

${CHEWING_GUM.replace(/^# The History of Chewing Gum\n\n/, "")}`,
          },
          [
            { label: "Paragraph A", answer: "4" },
            { label: "Paragraph B", answer: "3" },
            { label: "Paragraph C", answer: "1" },
            { label: "Paragraph D", answer: "7" },
            { label: "Paragraph E", answer: "5" },
            { label: "Paragraph F", answer: "2" },
          ]
        ),

        /* Task 3 — which paragraph holds the information */
        ...table(
          {
            prefix: "3",
            task: "reading-3",
            title: "Task 3",
            instructions: `In which paragraph can we find information about …? Write the letter of the paragraph.`,
            context: `# The History of Chewing Gum

${CHEWING_GUM.replace(/^# The History of Chewing Gum\n\n/, "")}`,
          },
          [
            {
              label: "the components used to make modern chewing gum?",
              answer: "E",
            },
            {
              label: "the problems of developing the right recipe of bubble gum?",
              answer: "C",
            },
            { label: "the first commercial chewing gum?", answer: "C" },
            { label: "what makes chewing gum sweet?", answer: "E" },
            { label: "a traditional characteristic of bubble-gum?", answer: "D" },
            { label: "how popular chewing gum is today?", answer: "A" },
            {
              label: "the shapes of different kinds of chewing gum?",
              answer: "F",
            },
          ]
        ),

        /* Task 4 — five separate multiple-choice questions */
        ...choices(
          {
            prefix: "4",
            task: "reading-4",
            title: "Task 4",
            instructions: `Answer the questions about the text above. Choose the correct answer (A, B or C).`,
            context: `# The History of Chewing Gum

${CHEWING_GUM.replace(/^# The History of Chewing Gum\n\n/, "")}`,
          },
          [
            {
              stem: "The Pilgrims mentioned in Paragraph B were …",
              options: [
                "the Spanish conquistadors led by Hernando de Soto in 1539-1542.",
                "the English who came to North America on the Mayflower in 1620.",
                "the Vikings led to North America by Leif Erikson around A.D. 1000.",
              ],
              answer: 1,
            },
            {
              stem: "Natural sap from trees was used for making chewing gum in the past …",
              options: [
                "but is no longer used today.",
                "and is still often used today.",
                "and is the only base used today.",
              ],
              answer: 1,
            },
            {
              stem: "Sapodilla, spruce and mastic are the names of …",
              options: ["trees.", "chemicals.", "gum ingredients."],
              answer: 0,
            },
            {
              stem: "In some ways, making bubble gum is similar to making:",
              options: ["paint.", "sugar.", "bread."],
              answer: 2,
            },
            {
              stem: "Which state is not associated with the early history of industrially produced chewing gum?",
              options: ["Maine", "Pennsylvania", "Massachusetts"],
              answer: 2,
            },
          ]
        ),
      ],
    },

    /* ---------------------------------------------------------------- */
    /* USE OF ENGLISH                                                    */
    /* ---------------------------------------------------------------- */
    {
      id: "use-of-english",

      title: "Use of English (45 min)",

      questions: [
        intro(
          "0",
          "Use of English (45 min)",
          `You are now proceeding to the lexicogrammatical competency segment of the test.
The maximum recommended time of completion for this segment is 45 minutes.
You may earn up to 45 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        /* Task 1 — 20 gaps, four options each */
        ...choices(
          {
            prefix: "1",
            task: "uoe-1",
            title: "Task 1",
            instructions: `Read the text below and choose the word that fits best for each space. The first one is done for you.`,
            context: `# A Horse of His Own

Luke was going to be fifteen. More than (0) something, he wanted a horse for his birthday. He and his family lived on a farm, so why (1) ______ he have a horse to call his own? So far, he (2) ______ allowed to have his own horse. This year (3) ______ to be different. Luke's father said that Luke could have a horse if he could buy it (4) ______. Dad would pay Luke for chores he did on (5) ______ farm. (6) ______ Luke could buy the horse he wanted. For his birthday (7) ______ parents would buy all of the main horse supplies and equipment Luke would (8) ______. Luke liked (9) ______ deal. Then the horse would really belong to (10) ______. It (11) ______ his responsibility to feed, clean and exercise his horse. Luke worked (12) ______ for a whole year. (13) ______, he had enough money to buy a horse.

Luke found the perfect horse at a stable by (14) ______ farm. The horse had (15) ______ shiny brown hair and beautiful clever eyes. Luke was (16) ______ excited that he shouted, “He is wonderful! He will be my friend (17) ______”. Luke was glad he couldn't have a horse (18) ______ now. He was (19) ______ grown up now and could take good care (20) ______ a horse himself.`,
          },
          [
            {
              options: ["could", "couldn't", "can", "can't"],
              answer: 1,
            },
            {
              options: ["haven't been", "hasn't been", "hadn't been", "had to be"],
              answer: 2,
            },
            {
              options: ["was going", "going", "will be going", "went"],
              answer: 0,
            },
            {
              options: ["he", "his", "him", "himself"],
              answer: 3,
            },
            {
              options: ["—", "a", "an", "the"],
              answer: 3,
            },
            {
              options: ["Then", "Than", "There", "Their"],
              answer: 0,
            },
            {
              options: ["Luke", "Lukes", "Luke's", "looks"],
              answer: 2,
            },
            {
              options: ["may", "need", "have to", "must"],
              answer: 1,
            },
            {
              options: ["these", "there", "those", "this"],
              answer: 3,
            },
            {
              options: ["he", "he's", "him", "his"],
              answer: 2,
            },
            {
              options: ["will", "will be", "would", "would be"],
              answer: 3,
            },
            {
              options: ["heavy", "heavily", "hard", "hardly"],
              answer: 2,
            },
            {
              options: ["In conclusion", "Finally", "In summary", "Moreover"],
              answer: 1,
            },
            {
              options: ["their", "there", "there're", "they're"],
              answer: 0,
            },
            {
              options: ["—", "a", "an", "the"],
              answer: 1,
            },
            {
              options: ["—", "so", "such", "as"],
              answer: 1,
            },
            {
              options: ["for good", "for long", "forever", "for a while"],
              answer: 2,
            },
            {
              options: ["as long as", "until", "since", "previously"],
              answer: 1,
            },
            {
              options: ["more", "much", "most", "most of all"],
              answer: 0,
            },
            {
              options: ["—", "for", "about", "of"],
              answer: 3,
            },
          ]
        ),

        /* Task 2 — portmanteau words */
        ...table(
          {
            prefix: "2",
            task: "uoe-2",
            title: "Task 2",
            start: 11,
            instructions: `A portmanteau word is a new word made out of parts of two words: breakfast + lunch = brunch.
Make a portmanteau word by choosing the second word from the box. Write only the portmanteau word. The number of letters each portmanteau word has is written in the brackets. Follow the example. A word with a spelling mistake will not be counted as the correct answer.`,
            context: `# Word box

roleplay · night · hotel · enormous · comedy · mail · bridge · network · fog · angry · Cambridge · seminar · blog · icicle · organism

Example: tragedy + comedy = tragicomedy (11 letters)`,
          },
          [
            { label: "Oxford + ______ = ______ (8 letters)", answer: "Oxbridge" },
            { label: "Motor + ______ = ______ (5 letters)", answer: "motel" },
            { label: "Hungry + ______ = ______ (6 letters)", answer: "hangry" },
            { label: "Smoke + ______ = ______ (4 letters)", answer: "smog" },
            { label: "Fourteen + ______ = ______ (9 letters)", answer: "fortnight" },
            { label: "Costume + ______ = ______ (7 letters)", answer: "cosplay" },
            { label: "Web + ______ = ______ (7 letters)", answer: "webinar" },
            { label: "Video + ______ = ______ (4 letters)", answer: "vlog" },
            { label: "Cybernetic + ______ = ______ (6 letters)", answer: "cyborg" },
            { label: "Situation + ______ = ______ (6 letters)", answer: "sitcom" },
            {
              label: "Interconnected + ______ = ______ (8 letters)",
              answer: "internet",
              accept: ["Internet"],
            },
            { label: "Pop + ______ = ______ (8 letters)", answer: "popsicle" },
            { label: "Electronic + ______ = ______ (5 letters)", answer: "email" },
            { label: "Gigantic + ______ = ______ (9 letters)", answer: "ginormous" },
          ]
        ),

        /* Task 3 — split the run-together sentence */
        ...table(
          {
            prefix: "3",
            task: "uoe-3",
            title: "Task 3",
            start: 25,
            instructions: `Divide the following into words so that you get a sentence that makes sense. Write the whole sentence. Make sure you don't make any spelling mistakes. A word with a spelling mistake will not be counted as the correct answer.`,
            context: `Example: Dividethefollowingintowordstomakeasentence.
Divide the following into words to make a sentence.`,
          },
          [
            {
              label: "Imagineusingaplanetogoshopping.",
              answer: "Imagine using a plane to go shopping.",
            },
            {
              label: "Hereachedforthestarsandfoundhisdream.",
              answer: "He reached for the stars and found his dream.",
            },
            {
              label: "Youareatruegifttothosewhoknowandloveyou.",
              answer: "You are a true gift to those who know and love you.",
            },
          ]
        ),

        /* Task 4 — replace the underlined words */
        ...table(
          {
            prefix: "4",
            task: "uoe-4",
            title: "Task 4",
            instructions: `Write the word that best replaces the underlined words in each sentence.`,
            context: `# Word box

uphold · upbeat · update · backdrop · uproar · upstream · backtracked · backfired`,
          },
          [
            {
              label:
                "The news of the soccer team's victory put our school in a major state of noisy confusion.",
              answer: "uproar",
            },
            {
              label:
                "Pablo's scheme to trick his friend ended up causing the opposite effect from the one he wanted. His friend tricked him, instead!",
              answer: "backfired",
            },
            {
              label:
                "The play's first act took place in front of a forest scene painted at the back of the stage.",
              answer: "backdrop",
            },
            {
              label:
                "Andrea writes sad poems, but my poems are more cheerful and optimistic.",
              answer: "upbeat",
            },
            {
              label:
                "One of the government's jobs is to protect and defend people's civil rights.",
              answer: "uphold",
            },
            {
              label:
                "Supporting an unpopular plan can be like swimming against the current.",
              answer: "upstream",
            },
            {
              label:
                "Mom asked for an explanation of the latest details on my math grade.",
              answer: "update",
            },
            {
              label:
                "When I noticed that I'd lost a mitten, I retraced my steps until I found it.",
              answer: "backtracked",
            },
          ]
        ),
      ],
    },
  ],
};

export default municipal2024Eight;
