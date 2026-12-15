import type { Paper } from "../../types/paper";

import {
  choices,
  intro,
  matching,
  table,
} from "./authoring";

/**
 * The flyer is the material for items 1–9, so it is written once and shared
 * between the four groups that ask about it. Paragraph numbers are part of the
 * text: four items ask which paragraph carries which information.
 */
const FULLERSBURG_FLYER = `# FULLERSBURG OUTDOOR EDUCATION CENTER

(1) Fullersburg Outdoor Education Center contains several hundred acres of wooded land along the Salt River. There is a variety of trees, a swamp area, and a dry creek bed. During the Great Depression, the Civilian Conservation Corps planted trees and built shelters throughout the center.

(2) A heated lodge allows the center to operate all year round. The lodge has a large classroom, a kitchen, a glassed-in dining area with a breathtaking view of the woods and river, a nature museum, two bunk rooms (one for girls and one for boys), each with three bathrooms, and private sleeping quarters for chaperones.

(3) The daily schedule for students at Fullersburg includes breakfast and clean-up, an outdoor activity followed by an instructional session, lunch and clean-up, another outdoor activity followed by an instructional session, and supper and clean-up. After supper, there are recreational activities. Before bedtime, students have treats, an evening program, and then showers.

(4) Some of the outdoor activities that students can choose include archery, horseback riding, hiking, orienteering, animal tracking, bird watching, fishing, and canoeing. If there is enough snow on the ground, students may choose cross-country skiing, sledding, or snowshoeing as an activity. If the river is frozen, students may play broom hockey or ice skate.`;

/**
 * The poem is the material for items 25–29. Jane Yolen's line breaks are kept:
 * the idioms the questions ask about are spread over lines, and item 27 quotes
 * them back.
 */
const SHOES_POEM = `# SHOES
## By Jane Yolen

I could have danced
all night in shoes
of gray-squirrel fur,
perhaps.

Or even leather
tie-up boots,
with fancy colored
straps.

I could have danced
in wooden clogs
or easy-peasy
runners.

I could have put on
moccasins.
Those would have been
real stunners.

I could have danced
all night in those
to give the prince
huge shivers.

Instead I wore shoes
made of glass
that cut my feet
to slivers.`;

/**
 * Муниципальный этап ВсОШ 2026–2027, 7–8 классы.
 *
 * The short paper: 88 points, 90 minutes, no Writing. Its first segment is
 * integrated — one flyer feeds nine reading items and one talk feeds fifteen
 * listening ones — which is why the section count is three, not four.
 */
const municipal2026Eight: Paper = {
  id: "municipal-2026-7-8",

  title: "Муниципальный этап ВсОШ",

  year: 2026,

  level: "7–8 классы",

  duration: 90,

  taskPdf: true,

  sections: [
    /* ---------------------------------------------------------------- */
    /* INTEGRATED LISTENING AND READING                                  */
    /* ---------------------------------------------------------------- */
    {
      id: "integrated",

      title: "Integrated Listening and Reading (35 min)",

      questions: [
        intro(
          "0",
          "Integrated Listening and Reading (35 min)",
          `You are now proceeding to the integrated listening and reading segment of the test.
The maximum recommended time of completion for this segment is 35 minutes: 20 minutes for reading and 15 minutes for listening.
You may earn up to 30 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        /* Task 1 — the flyer (items 1–9) */
        ...choices(
          {
            prefix: "1",
            task: "integrated-1",
            title: "Task 1",
            instructions: `Read the flyer that was sent to eighth-grade students and their parents and answer the following questions. For items 1–6, choose the correct answer (A, B, C or D).`,
            context: FULLERSBURG_FLYER,
          },
          [
            {
              stem: "What is the main purpose of this text?",
              options: [
                "to provide information",
                "to instruct visitors",
                "to attract tourists",
                "to teach history",
              ],
              answer: 0,
            },
            {
              stem: "Which paragraph has information about the accommodation at the center?",
              options: ["1", "2", "3", "4"],
              answer: 1,
            },
            {
              stem: "Which paragraph has a bit of information about the climate at Fullersburg?",
              options: ["1", "2", "3", "4"],
              answer: 3,
            },
            {
              stem: "Which paragraph sums up students’ timetable at the center?",
              options: ["1", "2", "3", "4"],
              answer: 2,
            },
            {
              stem: "Which paragraph has information about the history of The Fullersburg Outdoor Education Center?",
              options: ["1", "2", "3", "4"],
              answer: 0,
            },
            {
              stem: "Which paragraph has information about the geography at Fullersburg?",
              options: ["1", "2", "3", "4"],
              answer: 0,
            },
          ]
        ),

        ...matching(
          {
            prefix: "7",
            task: "integrated-7",
            title: "Task 1",
            instructions: `Match the words from the text with their synonyms.`,
            context: `# Synonyms:

A) snacks

B) room

C) rest

D) supervisor

E) house

F) work

G) bed`,
          },
          [
            { label: "lodge", answer: "E" },
            { label: "operate", answer: "F" },
            { label: "bunk", answer: "G" },
            { label: "quarter", answer: "B" },
            { label: "chaperone", answer: "D" },
            { label: "recreation", answer: "C" },
            { label: "treats", answer: "A" },
          ]
        ),

        ...choices(
          {
            prefix: "8",
            task: "integrated-8",
            title: "Task 1",
            start: 8,
            instructions: `Answer the question about the flyer above. Choose the correct answer (A or B).`,
            context: FULLERSBURG_FLYER,
          },
          [
            {
              stem: "In which country is The Fullersburg Outdoor Education Center most likely located?",
              options: ["The UK", "The USA"],
              answer: 1,
            },
          ]
        ),

        ...choices(
          {
            prefix: "9",
            task: "integrated-9",
            title: "Task 1",
            start: 9,
            context: FULLERSBURG_FLYER,
          },
          [
            {
              stem: "Choose the best sentence to complete the text.",
              options: [
                "East of Fullersburg Outdoor Education Center there is Dean Nature Sanctuary famous for its beehives and excellent honey that can be bought on site.",
                "Dogs are not allowed at Fullersburg Outdoor Education Center; they are allowed in the surrounding forest but must be on leashes no longer than 10 feet.",
                "Fullersburg Outdoor Education Center offers students a chance to learn about nature while enjoying a wide range of outdoor activities.",
                "Fullersburg Outdoor Education Center provides students with comfortable accommodation during their stay.",
              ],
              answer: 2,
            },
          ]
        ),

        /* Task 2 — the talk (items 10–24) */
        ...choices(
          {
            prefix: "10",
            task: "integrated-2",
            title: "Task 2",
            start: 10,
            audioFile: "municipal-2026-7-8/listening-1",
            instructions: `Now listen to a talk about an outdoor education program for eighth-graders given by the school administrator at the parents and students’ meeting and imagine that you are one of the students. Which questions would you still need to ask the school administrator after reading the flyer and listening to his talk? Choose the questions that CANNOT be answered using the information from either the flyer or the talk.

You will hear the talk three times. Now you have 30 seconds to read the questions.`,
          },
          [
            {
              stem: "How will we get to Fullersburg Outdoor Education Center?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "What is the date of our departure from school?",
              options: ["Ask", "Don’t ask"],
              answer: 0,
            },
            {
              stem: "Since the nights are still cold, will it be cold to sleep in the house or is there a heating system in place?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "Do we need to bring our own food?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "How much will I have to pay for the participation in this outdoor program?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "What kinds of outdoor activities will we be able to participate in?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "What do I need to do to be chosen to participate in this outdoor program?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "If all eighth-grade teachers go to Fullersburg Education Center as chaperones, who will teach those eighth-graders who will not participate in this program and continue going to school?",
              options: ["Ask", "Don’t ask"],
              answer: 0,
            },
            {
              stem: "Will the activities in Fullersburg Outdoor Education Center be taught by eighth-grade teachers from our school?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "How many students can go to Fullersburg Outdoor Education Center?",
              options: ["Ask", "Don’t ask"],
              answer: 0,
            },
            {
              stem: "Will we all sleep in one room at Fullersburg Outdoor Education Center?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "Are the bathrooms at Fullersburg Outdoor Education Center inside the building or outside?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "Will I be able to take a shower at Fullersburg Outdoor Education Center?",
              options: ["Ask", "Don’t ask"],
              answer: 1,
            },
            {
              stem: "Do we need to bring our own pillows, blankets, sheets and towels?",
              options: ["Ask", "Don’t ask"],
              answer: 0,
            },
            {
              stem: "What kinds of trees and animals will I be able to see around Fullersburg Outdoor Education Center?",
              options: ["Ask", "Don’t ask"],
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

      title: "Reading (15 min)",

      questions: [
        intro(
          "0",
          "Reading (15 min)",
          `You are now proceeding to the reading comprehension segment of the test.
The maximum recommended time of completion for this segment is 15 minutes.
You may earn up to 8 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        ...choices(
          {
            prefix: "25",
            task: "reading-25",
            title: "Task 1",
            start: 25,
            instructions: `Read the poem by an American children’s writer Jane Yolen and do the tasks that follow.`,
            context: SHOES_POEM,
          },
          [
            {
              stem: "Which famous fairy-tale character is speaking in this poem?",
              options: [
                "Beauty from Beauty and the Beast",
                "Princess from The Princess and the Pea",
                "Mermaid from The Little Mermaid",
                "Gretel from Hansel and Gretel",
                "Beauty from Sleeping Beauty",
                "Jack from Jack and the Beanstalk",
                "Cinderella from Cinderella",
                "Little Red Riding Hood from Little Red Riding Hood",
                "Snow White from Snow White and the Seven Dwarfs",
                "Goldilocks from The Three Bears",
                "Troll from The Billy Goats Gruff",
              ],
              answer: 6,
            },
          ]
        ),

        ...choices(
          {
            prefix: "26",
            task: "reading-26",
            title: "Task 1",
            start: 26,
            instructions: `An allusion is a reference to a famous person, place, event, or literary work without naming it directly. The writer expects the reader to recognize the reference. In addition to the famous fairy tale, this poem has an allusion to a well-known musical (later made into a film) based on a play by a famous British playwright.`,
            context: SHOES_POEM,
          },
          [
            {
              stem: "Choose the name of the musical.",
              options: [
                "The Sound of Music",
                "Camelot",
                "The Wizard of Oz",
                "My Fair Lady",
                "The Lion King",
                "Wicked",
                "Beauty and the Beast",
                "Mary Poppins",
              ],
              answer: 3,
            },
          ]
        ),

        ...table(
          {
            prefix: "27",
            task: "reading-27",
            title: "Task 1",
            instructions: `There are several idiomatic expressions in this poem. Use them to fill the gaps in the following sentences.`,
            context: SHOES_POEM,
          },
          [
            {
              label:
                "A) Solving the last algebra problem turned out to be ______ when the teacher explained the formula.",
              answer: "easy-peasy",
              accept: ["easy peasy"],
            },
            {
              label:
                "B) Her prom dress just arrived in the mail, and it is a ______.",
              answer: "stunner",
              accept: ["real stunner"],
            },
            {
              label:
                "C) Hearing the crowd sing my favourite song ______ me … (1)",
              answer: "gave",
            },
            {
              label: "C) … ______ . (2)",
              answer: "shivers",
              accept: ["the shivers", "huge shivers"],
            },
          ]
        ),

        ...table(
          {
            prefix: "28",
            task: "reading-28",
            title: "Task 1",
            start: 28,
            instructions: `There are several types of shoes mentioned in this poem.`,
            context: SHOES_POEM,
          },
          [
            {
              label:
                "Which word that means a type of shoe also has a standard, non-idiomatic dictionary meaning referring to people?",
              answer: "runners",
              accept: ["runner"],
            },
          ]
        ),

        ...choices(
          {
            prefix: "29",
            task: "reading-29",
            title: "Task 1",
            start: 29,
            instructions: `What is the main emotion expressed in this poem?`,
            context: SHOES_POEM,
          },
          [
            {
              options: ["Regret", "Satisfaction", "Happiness", "Surprise", "Pride"],
              answer: 0,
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

      title: "Use of English (40 min)",

      questions: [
        intro(
          "0",
          "Use of English (40 min)",
          `You are now proceeding to the lexicogrammatical competency segment of the test.
The maximum recommended time of completion for this segment is 40 minutes.
You may earn up to 50 points in this segment.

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
            context: `# Anna’s Visit to the Kremlin

When twelve-year-old Anna and her mother came to Moscow for the first time, they decided to visit the Kremlin. Anna (1) ______ pictures of it before, but she had never imagined that it would be (2) ______ impressive.

(3) ______ guide led the group to Cathedral Square, (4) ______ oldest square in the Kremlin. It is surrounded by (5) ______ magnificent cathedrals: the Assumption Cathedral, the Archangel Cathedral, and the Annunciation Cathedral. Anna admired the golden domes and the white stone walls that (6) ______ brightly in the morning sun.

The guide explained that the Assumption Cathedral was built in (7) ______ century. Many Russian tsars were crowned (8) ______.

While the guide (9) ______ about the Russian Orthodox metropolitans and patriarchs buried inside the cathedral, Anna noticed a large image of the Vladimirskaya Mother of God above (10) ______ southern entrance. The guide explained that (11) ______ monumental painting was considered one of the symbols protecting Russia.

The guide also (12) ______ the group that the original miracle-working Vladimirskaya Icon of the Mother of God had once been kept inside the Assumption Cathedral. For many years it was displayed in the Tretyakov Gallery, but in April 2026 it (13) ______ to the Cathedral of Christ the Saviour.

As the tour continued, Anna learned that the Kremlin had been built with the help of (14) ______ talented architects from different countries. (15) ______ of the magnificent churches and palaces that visitors (16) ______ today were designed by Italian masters.

Before (17) ______ Cathedral Square, Anna looked around one last time. She realised that the Kremlin was (18) ______ than a group of beautiful buildings. It was a place where history, art, and faith met, and where every stone seemed to (19) ______ a story. She knew that she would (20) ______ forget her first visit to the heart of Moscow.`,
          },
          [
            { options: ["sees", "saw", "has seen", "had seen"], answer: 3 },
            { options: ["so", "such", "like this", "like that"], answer: 0 },
            { options: ["They", "There", "Their", "Theirs"], answer: 2 },
            { options: ["a", "an", "the", "—"], answer: 2 },
            { options: ["three", "third", "the third", "third’s"], answer: 0 },
            {
              options: ["shine", "shone", "shining", "was shining"],
              answer: 1,
            },
            {
              options: ["fifteen", "fifteenth", "the fifteen", "the fifteenth"],
              answer: 3,
            },
            { options: ["there", "their", "they’re", "there are"], answer: 0 },
            {
              options: ["talks", "is talking", "was talking", "talking"],
              answer: 2,
            },
            { options: ["it", "its", "it’s", "it is"], answer: 1 },
            { options: ["this", "these", "those", "theirs"], answer: 0 },
            { options: ["said", "spoke", "talked", "told"], answer: 3 },
            { options: ["move", "is moving", "is moved", "was moved"], answer: 3 },
            { options: ["a lot", "lots", "many", "any"], answer: 2 },
            {
              options: ["Similar", "Several", "Separate", "Certainly"],
              answer: 1,
            },
            {
              options: ["admire", "admiring", "were admired", "are admired"],
              answer: 0,
            },
            { options: ["to leave", "leave", "left", "leaving"], answer: 3 },
            { options: ["much", "more much", "much more", "many more"], answer: 2 },
            { options: ["tell", "talk", "say", "speak"], answer: 0 },
            { options: ["ever", "never", "whenever", "forever"], answer: 1 },
          ]
        ),

        /* Task 2 — cultural symbols */
        ...table(
          {
            prefix: "2",
            task: "uoe-2",
            title: "Task 2",
            start: 21,
            instructions: `Which of the following words and expressions are cultural symbols of the USA, the UK, Australia or Ireland? Write the country.`,
          },
          [
            {
              label: "Apple pie",
              answer: "USA",
              accept: ["the USA", "US", "the US"],
            },
            { label: "Didgeridoo", answer: "Australia" },
            { label: "Riverdance", answer: "Ireland" },
            {
              label: "Baseball",
              answer: "USA",
              accept: ["the USA", "US", "the US"],
            },
            {
              label: "Union Jack",
              answer: "UK",
              accept: ["the UK", "Great Britain", "Britain"],
            },
            {
              label: "Bald eagle",
              answer: "USA",
              accept: ["the USA", "US", "the US"],
            },
            { label: "Celtic harp", answer: "Ireland" },
            { label: "Boomerang", answer: "Australia" },
            {
              label: "Uncle Sam",
              answer: "USA",
              accept: ["the USA", "US", "the US"],
            },
            {
              label: "Fish and Chips",
              answer: "UK",
              accept: ["the UK", "Great Britain", "Britain"],
            },
            { label: "Outback", answer: "Australia" },
            { label: "Shamrock", answer: "Ireland" },
            { label: "Leprechaun", answer: "Ireland" },
            {
              label: "Stonehenge",
              answer: "UK",
              accept: ["the UK", "Great Britain", "Britain"],
            },
            { label: "Great Barrier Reef", answer: "Australia" },
            {
              label: "Beefeaters",
              answer: "UK",
              accept: ["the UK", "Great Britain", "Britain"],
            },
            {
              label: "Statue of Liberty",
              answer: "USA",
              accept: ["the USA", "US", "the US"],
            },
            {
              label: "Afternoon tea",
              answer: "UK",
              accept: ["the UK", "Great Britain", "Britain"],
            },
            { label: "Emu", answer: "Australia" },
            { label: "St. Patrick", answer: "Ireland" },
          ]
        ),

        /* Task 3 — finish the poem */
        ...table(
          {
            prefix: "3",
            task: "uoe-3",
            title: "Task 3",
            start: 41,
            instructions: `Onomatopoeia is the use of words that imitate sounds made by nature, animals or objects. Tick-tock, meow, bang and buzz are all examples of onomatopoeia. The famous American children’s poet Shel Silverstein wrote a humorous poem in which he plays with the sounds and meanings of words. Choose the right word to complete each line. The first one is done for you.`,
            context: `# HAPPY NEW
## by Shel Silverstein

Words: Ah-choo · Boo · Chew · Choo-choo · Cuckoo · Flu · Pee-yoo · Shoe · Too-woo · Yahoo

Joe yelled, “Happy New Year.”
The cow yelled, “Happy *Moo* Year.”`,
          },
          [
            {
              label: "The ghost yelled, “Happy ______ Year.”",
              answer: "Boo",
            },
            {
              label: "The doctor yelled, “Happy ______ Year.”",
              answer: "Flu",
            },
            {
              label: "The penguin yelled, “Happy ______ Year.”",
              answer: "Ah-choo",
              accept: ["Ah choo", "Achoo"],
            },
            {
              label: "The skunk yelled, “Happy ______ Year.”",
              answer: "Pee-yoo",
              accept: ["Pee yoo", "Peeyoo"],
            },
            {
              label: "The owl yelled, “Happy ______ Year.”",
              answer: "Too-woo",
              accept: ["Too woo", "Toowoo"],
            },
            {
              label: "The cowboy yelled, “Happy ______ Year.”",
              answer: "Yahoo",
            },
            {
              label: "The trainman yelled, “Happy ______ Year.”",
              answer: "Choo-choo",
              accept: ["Choo choo", "Chocho"],
            },
            {
              label: "The clock man yelled, “Happy ______ Year.”",
              answer: "Cuckoo",
            },
            {
              label: "The barefoot man, “Happy ______ Year.”",
              answer: "Shoe",
            },
            {
              label: "The hungry man yelled, “Happy ______ Year.”",
              answer: "Chew",
            },
          ]
        ),
      ],
    },
  ],
};

export default municipal2026Eight;
