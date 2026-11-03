import type { Paper } from "../../types/paper";

const municipal2024: Paper = {
  id: "municipal-2024",

  title: "Муниципальный этап ВсОШ",

  year: 2025,

  level: "10-11 классы",

  duration: 180,

  sections: [
    {
      id: "listening",

      title: "Listening (15 min)",

      questions: [
        {
          id: "1",

          title: "Task 1",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

1. Gina has dreamt of being a pilot since her childhood.
          `,

          type: "truefalse",

          correctAnswer: false,

          userAnswer: null,
        },

        {
          id: "2",

          title: "Task 1",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

2. Before becoming a pilot Gina worked as a vet for a few years.
          `,

          type: "truefalse",

          correctAnswer: false,

          userAnswer: null,
        },

        {
          id: "3",

          title: "Statement Evaluation",

          prompt: `
True or False:

The author agrees with the statement.
          `,

          type: "truefalse",

          correctAnswer: true,

          userAnswer: null,
        },
      ],
    },

    {
      id: "use-of-english",

      title: "Use of English",

      questions: [
        {
          id: "4",

          title: "Vocabulary",

          prompt: `
Choose the most appropriate word to complete the sentence.
          `,

          type: "mcq",

          options: [
            "accept",
            "except",
            "expect",
            "adapt",
          ],

          correctAnswer: 0,

          userAnswer: null,
        },

        {
          id: "5",

          title: "Gap Fill",

          prompt: `
Complete the sentence with ONE suitable word.
          `,

          type: "short",

          correctAnswer: "although",

          userAnswer: null,
        },

        {
          id: "6",

          title: "Find the Error",

          prompt: `
Click every incorrect word in the sentence.

He go to school yesterday.
          `,

          type: "error-highlight",

          correctHighlights: [1],

          userAnswer: [],

          userHighlights: [],
        },
      ],
    },

    {
      id: "writing",

      title: "Writing",

      questions: [
        {
          id: "7",

          title: "Essay",

          prompt: `
Write approximately 200 words about your school life.

Include:

• challenges

• achievements

• future goals
          `,

          type: "long",

          userAnswer: "",
        },
      ],
    },
  ],
};

export default municipal2024;