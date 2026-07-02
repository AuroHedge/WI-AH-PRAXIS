import type { Paper } from "../../types/paper";

const municipal2024: Paper = {
  id: "municipal-2024",
  title: "Municipal English Exam 2024",
  year: 2024,
  level: "B1-B2",
  duration: 90,

  sections: [
    {
      id: "reading",
      title: "Reading",
      questions: [
        {
          id: 1,
          title: "Read the text and choose the correct answer.",
          type: "mcq",
          userAnswer: null,
        },
        {
          id: 2,
          title: "What is the main idea of the passage?",
          type: "short",
          userAnswer: null,
        },
        {
          id: 3,
          title: "True or False: The author agrees with the statement.",
          type: "truefalse",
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
          title: "Choose the correct word to complete the sentence.",
          type: "mcq",
          userAnswer: null,
        },
        {
          id: 5,
          title: "Fill in the missing word.",
          type: "short",
          userAnswer: null,
        },
        {
          id: 6,
          title: "Correct the sentence: 'He go to school yesterday.'",
          type: "error-highlight",
          userAnswer: null,
        },
      ],
    },

    {
      id: "writing",
      title: "Writing",
      questions: [
        {
          id: 7,
          title: "Write a short essay about your school life.",
          type: "long",
          userAnswer: null,
        },
      ],
    },
  ],
};

export default municipal2024;