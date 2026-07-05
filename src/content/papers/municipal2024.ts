import type { Paper } from "../../types/paper";

const municipal2024: Paper = {
  id: "municipal-2024",

  title: "Муниципальный этап ВсОШ",

  year: 2024,

  level: "9–11 классы",

  duration: 90,

  sections: [
    {
      id: "reading",

      title: "Reading",

      questions: [
        {
          id: 1,

          title: "Questions 1–3",

          prompt: `
Read the passage below and choose the best answer for each question.

(The real passage would be inserted here.)
          `,

          type: "mcq",

          options: [
            "The author's opinion is optimistic.",
            "The author remains neutral.",
            "The author criticises the issue.",
            "The author never expresses an opinion.",
          ],

          correctAnswer: 2,

          userAnswer: null,
        },

        {
          id: 2,

          title: "Main Idea",

          prompt: `
What is the main idea of the passage?

Answer using one concise sentence.
          `,

          type: "short",

          correctAnswer:
            "The passage explains the importance of critical thinking.",

          userAnswer: null,
        },

        {
          id: 3,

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
          id: 4,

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
          id: 5,

          title: "Gap Fill",

          prompt: `
Complete the sentence with ONE suitable word.
          `,

          type: "short",

          correctAnswer: "although",

          userAnswer: null,
        },

        {
          id: 6,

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
          id: 7,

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