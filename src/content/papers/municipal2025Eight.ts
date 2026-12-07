import type { Paper } from "../../types/paper";

import {
  checkboxes,
  choices,
  intro,
  table,
  wordFormation,
} from "./authoring";

/**
 * The bicycle advertisement is the passage for three separate tasks, so it is
 * written once and shared. Sentence numbers are part of the text: items 9 and
 * 10 ask about them.
 */
const SPEEDAWAY_AD = `# SPEEDAWAY — The only name in bicycles

(1) Our bicycles are the fastest ones on the road. (2) That's why SPEEDAWAY is the bicycle brand you know and trust. (3) We make our bicycles with the customer in mind. (4) Each bicycle is a SUPERIOR machine. (5) You can't buy anything better. (6) We guarantee that this bicycle will not be the CHEAPEST one you can buy. (7) But we do guarantee that it is the BEST brand you can buy.

(8) Our bicycles offer many special features. (9) Here are some of them:

• (10) 21 speeds
• (11) Light-touch gearshifts for easy and accurate shifting
• (12) Hand-pull brakes
• (13) 2-inch white sidewall tires
• (14) Gel-filled, cushioned seat
• (15) 26-inch aluminum frame – This NEW and IMPROVED frame combines a reliably sturdy frame with the weight of a feather to produce a bicycle that seems to fly down the road.
• (16) 5-function electronic trip-monitor that displays: speed, distance, average speed per mile, and length of time.

(17) We truly believe in our bicycles. (18) We are so sure you will like our bicycles that we will give you THREE FREE GIFTS – a safety helmet, a water bottle and a pouch bag – when you purchase a SPEEDAWAY bicycle. (19) If you are not satisfied with your bicycle, you may return it for your money back. (20) BUT YOU GET TO KEEP THE FREE GIFTS!

(21) Hurry on down to your local sporting goods store. (22) If they don't have this bicycle, it's because they're sold out! (23) Everyone *carries* our brand. (24) Buy SPEEDAWAY! (25) You'll thank yourself for many years to _______.`;

/**
 * Муниципальный этап ВсОШ 2025–2026, 7–8 классы.
 *
 * Shorter than the senior papers: 90 minutes, no Writing, and the UoE section
 * is a single-word answer throughout rather than a transformation set.
 */
const municipal2025Eight: Paper = {
  id: "municipal-2025-7-8",

  title: "Муниципальный этап ВсОШ",

  year: 2025,

  level: "7–8 классы",

  duration: 90,

  taskPdf: true,

  sections: [
    /* ---------------------------------------------------------------- */
    /* LISTENING                                                         */
    /* ---------------------------------------------------------------- */
    {
      id: "listening",

      title: "Listening (15 min)",

      questions: [
        intro(
          "0",
          "Listening (15 min)",
          `You are now proceeding to the listening comprehension segment of the test.
The maximum recommended time of completion for this segment is 15 minutes.
You may earn up to 13 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        ...choices(
          {
            prefix: "1",
            task: "listening-1",
            title: "Task 1",
            audioFile: "municipal-2025-7-8/listening-1",
            instructions: `Listen to two parts of a guided tour of historic buildings in Moscow and decide whether the following five statements are TRUE, FALSE or NOT STATED according to the text you hear. After that, answer seven more questions. You will hear the text three times.`,
          },
          [
            {
              stem: "The British Ambassador changed the interior of Pavel Kharitonenko's house to make it look like an English gothic castle.",
              options: ["True", "False", "Not Stated"],
              answer: 1,
            },
            {
              stem: "Sergey Yesenin was married to an American dancer.",
              options: ["True", "False", "Not Stated"],
              answer: 0,
            },
            {
              stem: "A new building of the British Embassy was built in 2000 next to the British Ambassador's residence, across the river from the Kremlin.",
              options: ["True", "False", "Not Stated"],
              answer: 1,
            },
            {
              stem: "The door to the balcony of the residence of the British Ambassador doesn't open.",
              options: ["True", "False", "Not Stated"],
              answer: 1,
            },
            {
              stem: "You can see Spaso House in Vasiliy Polenov's painting \"Moscow Courtyard\".",
              options: ["True", "False", "Not Stated"],
              answer: 2,
            },
          ]
        ),

        ...choices(
          {
            prefix: "2",
            task: "listening-2",
            title: "Task 2",
            start: 6,
            // The one recording is the whole segment (14 minutes for a
            // 15-minute section); Task 2 explicitly says "the same tour".
            audioFile: "municipal-2025-7-8/listening-1",
            instructions: `Listen to the same tour and answer the questions. Choose the correct answer (A, B or C).`,
          },
          [
            {
              stem: "Which building is older?",
              options: [
                "Residence of the British Ambassador",
                "Residence of the US Ambassador",
              ],
              answer: 0,
            },
            {
              stem: "The history of which building is connected to a literary work?",
              options: [
                "Residence of the British Ambassador",
                "Residence of the US Ambassador",
              ],
              answer: 1,
            },
            {
              stem: "The history of which building is connected to a painting?",
              options: [
                "Residence of the British Ambassador",
                "Residence of the US Ambassador",
              ],
              answer: 1,
            },
            {
              stem: "Which building stands on the bank of the Moskva River?",
              options: [
                "Residence of the British Ambassador",
                "Residence of the US Ambassador",
              ],
              answer: 0,
            },
            {
              stem: "Which building served as both the embassy and the ambassador's residence?",
              options: [
                "Residence of the British Ambassador",
                "Residence of the US Ambassador",
              ],
              answer: 0,
            },
            {
              stem: "When the guide says, \"You've done your homework, haven't you!\", he is …",
              options: [
                "surprised that the tourist has done homework that was given to them.",
                "happy that the tourist showed good knowledge of Russian culture.",
                "unhappy that the tourist has interrupted him and is making fun of the tourist.",
              ],
              answer: 1,
            },
          ]
        ),

        checkboxes(
          {
            id: "12",
            title: "Task 3 - Item 12",
            prompt: `<audiofile municipal-2025-7-8/listening-1>

12. Mark all the people that stayed at the building that became the British Ambassador's residence, according to the tour guide:
`,
          },
          [
            "Sergey Yesenin",
            "Mikhail Bulgakov",
            "Isadora Duncan",
            "Anatoly Lunacharsky",
            "Herbert Wells",
            "Vasily Polenov",
          ],
          [2, 4]
        ),
      ],
    },

    /* ---------------------------------------------------------------- */
    /* READING                                                           */
    /* ---------------------------------------------------------------- */
    {
      id: "reading",

      title: "Reading (30 min)",

      questions: [
        intro(
          "0",
          "Reading (30 min)",
          `You are now proceeding to the reading comprehension segment of the test.
The maximum recommended time of completion for this segment is 30 minutes.
You may earn up to 19 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        ...choices(
          {
            prefix: "1",
            task: "reading-1",
            title: "Task 1",
            instructions: `Read the advertisement of a bicycle and do the tasks that follow. For items 1–7, choose the correct answer (A, B, C or D).`,
            context: SPEEDAWAY_AD,
          },
          [
            {
              stem: "Fill in the gap in the last sentence of the text:",
              options: ["come", "go", "enjoy", "bike"],
              answer: 0,
            },
            {
              stem: "In sentence 23 the word \"carries\" is closest in meaning to…",
              options: ["buys", "sells", "uses", "rides"],
              answer: 1,
            },
            {
              stem: "What change should be made in sentence 18 to make it grammatically correct?",
              options: [
                "Change \"give you THREE FREE GIFTS\" to \"give your THREE FREE GIFTS\".",
                "Change \"a SPEEDAWAY bicycle\" to \"the SPEEDAWAY bicycle\".",
                "Change \"you purchase\" to \"you will purchase\".",
                "Nothing needs to be changed.",
              ],
              answer: 3,
            },
            {
              stem: "Which of these is an opinion in the ad and may not be true?",
              options: [
                "You can't buy anything better…",
                "…electronic trip-monitor that displays: speed, distance,…",
                "…you may return it for your money back…",
                "…you get to keep the free gifts…",
              ],
              answer: 0,
            },
            {
              stem: "Which of these is NOT one of the features of the Speedaway bicycle?",
              options: [
                "2-inch white sidewall tires.",
                "a see-through plastic bug shield.",
                "hand-pull brakes.",
                "a gel-filled cushioned seat.",
              ],
              answer: 1,
            },
            {
              stem: "There is enough information in the ad to show that this product is –",
              options: [
                "made in the United States.",
                "sold in most sporting goods stores.",
                "the poorest-selling bicycle in the country.",
                "used by most professional sports stars.",
              ],
              answer: 1,
            },
            {
              stem: "This ad was written mainly to tell customers about –",
              options: [
                "the manufacturers of the Speedaway bicycle.",
                "a new invention that is being sold.",
                "the many features of a brand-name.",
                "the stores where you can buy bicycles.",
              ],
              answer: 2,
            },
          ]
        ),

        ...table(
          {
            prefix: "2",
            task: "reading-2",
            title: "Task 2",
            instructions: `The antonyms of the words below can be found in the text. Write the antonyms you find in the text.`,
            context: SPEEDAWAY_AD,
          },
          [
            { label: "danger", answer: "safety" },
            { label: "slowest", answer: "fastest" },
            { label: "worse", answer: "better" },
            { label: "inferior", answer: "superior" },
            {
              label: "take your time",
              answer: "hurry",
              accept: ["Hurry", "hurry on", "Hurry on"],
            },
          ]
        ),

        ...table(
          {
            prefix: "3",
            task: "reading-3",
            title: "Task 3",
            start: 9,
            instructions: `Answer the questions about the advertisement above using one word or a sentence number.`,
            context: SPEEDAWAY_AD,
          },
          [
            {
              label:
                "One of the sentences in the text has two examples of figurative language: metaphor and hyperbole. Which number sentence is it?",
              answer: "15",
              accept: ["(15)"],
            },
            {
              label:
                "Which word in sentence 15 is written with the American English spelling?",
              answer: "aluminum",
            },
            {
              label: "What is the British English spelling of this word?",
              answer: "aluminium",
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
You may earn up to 44 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        /* Task 1 — 20 gaps, four options each */
        ...choices(
          {
            prefix: "1",
            task: "uoe-1",
            title: "Task 1",
            instructions: `Read the text below and choose the word that fits best for each space.`,
            context: `# Planning a City

What do the streets in your city look like? Some cities have streets that are very straight and organized. In (1) ______ cities, it is easy to get from one place to (2) ______. (3) ______ cities have streets that twist and turn or seem to go nowhere. In these cities, (4) ______ may be difficult to find your way or give directions.

In the past, when a group of people moved to a new place and started (5) ______ a city, they had to decide how to plan the streets. (6) ______ city planners used something (7) ______ a grid system. A grid system has streets that cross (8) ______ other at right angles, (9) ______ squares on graph paper. This (10) ______ it easier to organize a city and find your way.

One famous example of this is (11) ______ city of Philadelphia, Pennsylvania. (12) ______ grid (13) ______ by William Penn in 1682. He divided the city into four sections around a central square. The streets were wide and easy to walk down, (14) ______ the streets of London, England, where Penn had lived. Penn left London for America after a great fire destroyed (15) ______ of the city in 1666. London had a maze of narrow streets that were hard to move around safely. Penn wanted to make (16) ______ that in his new city in America people could get around easily and safely. His plan for Philadelphia became a model. Other city builders in America followed Penn's ideas when (17) ______ street systems in new towns. Many modern cities around the world still use grid systems today because they make transportation and planning (18) ______ easier. (19) ______ contrast, older cities in Europe often have winding streets that grew naturally (20) ______ time, without a clear plan.`,
          },
          [
            { options: ["like", "so", "such", "this"], answer: 2 },
            { options: ["other", "others", "the other", "another"], answer: 3 },
            { options: ["Other", "Others", "The other", "Another"], answer: 0 },
            { options: ["it", "its", "this", "that"], answer: 0 },
            { options: ["build", "building", "built", "builder"], answer: 1 },
            { options: ["Any", "No", "Some", "None"], answer: 2 },
            { options: ["calling", "to call", "call", "called"], answer: 3 },
            { options: ["both", "every", "each", "one"], answer: 2 },
            { options: ["like", "alike", "such", "same"], answer: 0 },
            { options: ["doing", "does", "make", "makes"], answer: 3 },
            { options: ["—", "a", "an", "the"], answer: 3 },
            { options: ["It", "Its", "It's", "Their"], answer: 1 },
            {
              options: ["planned", "was planned", "is planned", "has been planned"],
              answer: 1,
            },
            { options: ["contrary", "contrast", "unlike", "different"], answer: 2 },
            { options: ["most", "more", "many", "lot"], answer: 0 },
            { options: ["clear", "certainly", "definite", "sure"], answer: 3 },
            {
              options: ["design", "designing", "designed", "having designed"],
              answer: 1,
            },
            { options: ["more", "much", "most", "some"], answer: 1 },
            { options: ["In", "On", "Upon", "As"], answer: 0 },
            { options: ["upon", "about", "over", "around"], answer: 2 },
          ]
        ),

        /* Task 2 — 15 gaps, one verb each */
        ...wordFormation(
          {
            prefix: "2",
            task: "uoe-2",
            title: "Task 2",
            instructions: `In the following text, fill the gaps with the correct form of one of the verbs – lie, lay, rise or raise.`,
            context: `At night, before I (1) ______ down, I always organize my desk. First, I organize my notebooks on the shelf. My papers often (2) ______ around out of order, so I gather them and (3) ______ them in a stack.

While I organize, my cat usually decides to (4) ______ on top of my computer! At this time I always (5) ______ my index finger and say to the cat: "No-no-no!" Then I pick her up and (6) ______ her on the bed.

Suddenly, I see her ears (7) ______ as she hears a noise outside. The noise makes both of us (8) ______ quickly to look out the window. Then I (9) ______ the blinds so we can see better.

This is the time when my neighbour Wendy takes her dog Lucy for a walk. The dog always barks while passing by our window. Wendy always tries to calm the dog down.

So, I (10) ______ my hand to wave at Wendy in a friendly way. Wendy (11) ______ her eyes to look at my window and waves back. "Hi, Wendy!" I say. "How's it going?"

I have to (12) ______ my voice a little, so she can hear me through the window. Wendy tells Lucy to (13) ______ down. We talk for a while.

Then she and Lucy continue their walk. My cat watches the moon (14) ______ in the east.

Finally, I (15) ______ down and fall asleep.`,
          },
          [
            { cue: "", answer: "lie" },
            { cue: "", answer: "lie" },
            { cue: "", answer: "lay" },
            { cue: "", answer: "lie" },
            { cue: "", answer: "raise" },
            { cue: "", answer: "lay" },
            { cue: "", answer: "rise" },
            { cue: "", answer: "rise" },
            { cue: "", answer: "raise" },
            { cue: "", answer: "raise" },
            { cue: "", answer: "raises" },
            { cue: "", answer: "raise" },
            { cue: "", answer: "lie" },
            { cue: "", answer: "rise" },
            { cue: "", answer: "lie" },
          ]
        ),

        /* Task 3 — finish the poem */
        ...table(
          {
            prefix: "3",
            task: "uoe-3",
            title: "Task 3",
            instructions: `Finish the lines of the poem using the -ation words from the box.`,
            context: `# Ations
by Shel Silverstein

Box: altercation, consideration, exaggeration, communication, reconciliation, civilization, salutation, conversation, cooperation`,
          },
          [
            {
              label: "If we meet and I say, \"Hi,\" That's a ______.",
              answer: "salutation",
            },
            {
              label: "If you ask me how I feel, That's ______.",
              answer: "consideration",
            },
            {
              label: "If we stop and talk a while, That's ______.",
              answer: "conversation",
            },
            {
              label:
                "If we understand each other, That's ______.",
              answer: "communication",
            },
            {
              label:
                "If we argue, scream and fight, That's an ______.",
              answer: "altercation",
            },
            {
              label: "If later we apologize, That's ______.",
              answer: "reconciliation",
            },
            {
              label:
                "If we help each other home, That's ______.",
              answer: "cooperation",
            },
            {
              label: "And all these actions added up Make ______.",
              answer: "civilization",
            },
            {
              label:
                "(And if I say this is a wonderful poem, Is that ______?)",
              answer: "exaggeration",
            },
          ]
        ),
      ],
    },
  ],
};

export default municipal2025Eight;
