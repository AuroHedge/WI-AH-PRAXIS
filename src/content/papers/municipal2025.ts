import type { Paper } from "../../types/paper";

const municipal2025: Paper = {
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
          id: "0",

          title: "Listening (15 min)",

          prompt: `
You are now proceeding to the listening comprehension segment of the test.
The maximum recommended time of completion for this segment is 15 minutes.
You may earn up to 15 points in this segment.        

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI
          `,

          type: "none",
          userAnswer: true,
        },


        {
          id: "1.1",

          task: "listening-1",

          title: "Task 1 - Item 1",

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
          id: "1.2",

          task: "listening-1",

          title: "Task 1 - Item 2",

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
          id: "1.3",

          task: "listening-1",

          title: "Task 1 - Item 3",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

3. For Gina, working as a teacher was enthusiasm-boosting experience.
          `,

          type: "truefalse",

          correctAnswer: false,

          userAnswer: null,
        },

        {
          id: "1.4",

          task: "listening-1",

          title: "Task 1 - Item 4",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

4. Gina has been working for a commerical airline for the last decade.
          `,

          type: "truefalse",

          correctAnswer: true,

          userAnswer: null,
        },

        {
          id: "1.5",

          task: "listening-1",

          title: "Task 1 - Item 5",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

5. Gina says that you can't become a captain if you don't have three thousand flying hours.
          `,

          type: "truefalse",

          correctAnswer: true,

          userAnswer: null,
        },

        {
          id: "1.6",

          task: "listening-1",

          title: "Task 1 - Item 6",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

6. Before taking off Gina gets information from the airport information desk to know about problems there.
          `,

          type: "truefalse",

          correctAnswer: false,

          userAnswer: null,
        },

        {
          id: "1.7",

          task: "listening-1",

          title: "Task 1 - Item 7",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

7. Gina thinks every pilot has to have a degree in maths.
          `,

          type: "truefalse",

          correctAnswer: false,

          userAnswer: null,
        },

        {
          id: "1.8",

          task: "listening-1",

          title: "Task 1 - Item 8",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

8. Gina thinks pilots should be taught people management skills.
          `,

          type: "truefalse",

          correctAnswer: true,

          userAnswer: null,
        },

        {
          id: "1.9",

          task: "listening-1",

          title: "Task 1 - Item 9",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

9. Passengers are not allowed on board until the pilot fixes a broken ice chiller.
          `,

          type: "truefalse",

          correctAnswer: false,

          userAnswer: null,
        },

        {
          id: "1.10",

          task: "listening-1",

          title: "Task 1 - Item 10",

          prompt: `
| For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the
| statements (1-10) are TRUE, or FALSE according to the text you hear. You
| will hear the text twice.

<audiofile>

10. Gina finds it magical to visit wonderful places.
          `,

          type: "truefalse",

          correctAnswer: false,

          userAnswer: null,
        },

        {
          id: "2.2",

          task: "listening-2",
          title: "Task 2 - Item 2",

          prompt: `
| For items 2-6 listen to a conversation. Choose the correct answer to
| answer questions 2-6. You will hear the text only once. 

<audiofile>

2. Allie thinks San Francisco is
  A) as beautiful as London.
  B) better than London.
  C) different from London.
  D) dirtier than London.
          `,

          type: "mcq",

          options: [
            "as beautiful as London.",
            "better than London.",
            "different from London.",
            "dirtier than London."
          ],

          correctAnswer: 2,

          userAnswer: null,
        },

        {
          id: "2.3",

          task: "listening-2",
          title: "Task 2 - Item 3",

          prompt: `
| For items 2-6 listen to a conversation. Choose the correct answer to
| answer questions 2-6. You will hear the text only once. 

<audiofile>

3. What is NOT TRUE about Allie?
  A) She isn't keen on living in San Francisco.
  B) She couldn't leave Europe to live in a different place.
  C) Her family lives in London.
  D) Allie has been different cities.
          `,

          type: "mcq",

          options: [
            "She isn't keen on living in San Francisco.",
            "She couldn't leave Europe to live in a different place.",
            "Her family lives in London.",
            "Allie has been different cities."
          ],

          correctAnswer: 1,

          userAnswer: null,
        },

        {
          id: "2.4",

          task: "listening-2",
          title: "Task 2 - Item 4",

          prompt: `
| For items 2-6 listen to a conversation. Choose the correct answer to
| answer questions 2-6. You will hear the text only once. 

<audiofile>

4. What does Mark say about Alcatraz?
  A) It is on the right of the boat.
  B) It was closed for visitors in 1963.
  C) It was a prison before 1963.
  D) It is Batman's favourite hiding place in comic books.
          `,

          type: "mcq",

          options: [
            "It is on the right of the boat",
            "It was closed for visitors in 1963.",
            "It was a prison before 1963.",
            "It is Batman's favourite hiding place in comic books."
          ],

          correctAnswer: 2,

          userAnswer: null,
        },

        {
          id: "2.5",

          task: "listening-2",
          title: "Task 2 - Item 5",

          prompt: `
| For items 2-6 listen to a conversation. Choose the correct answer to
| answer questions 2-6. You will hear the text only once. 

<audiofile>

5. Allie finds information about Alcatraz
  A) exciting.
  B) surprising.
  C) unexpected.
  D) eerie.
          `,

          type: "mcq",

          options: [
            "exciting.",
            "surprising.",
            "unexpected.",
            "eerie."
          ],

          correctAnswer: 0,

          userAnswer: null,
        },

        {
          id: "2.6",

          task: "listening-2",
          title: "Task 2 - Item 6",

          prompt: `
| For items 2-6 listen to a conversation. Choose the correct answer to
| answer questions 2-6. You will hear the text only once. 

<audiofile>

5. At the end of the conversation Mark feels
  A) cold.
  B) embarassed.
  C) pity.
  D) guilt.
          `,

          type: "mcq",

          options: [
            "cold.",
            "embarassed.",
            "pity.",
            "guilt."
          ],

          correctAnswer: 2,

          userAnswer: null,
        },
      ],
    },

    {
      id: "reading",

      title: "Reading (45 min)",

      questions: [

        {
          id: "0",

          title: "Reading (45 min)",

          prompt: `
You are now proceeding to the reading comprehension segment of the test.
The maximum recommended time of completion for this segment is 45 minutes.
You may earn up to 20 points in this segment.        

Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI
          `,

          type: "none",
          userAnswer: true,
        },

        {
          id: "1.1",

          title: "Task 1 - Item 1",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

1. What does Greta highlist as missing from her knowledge about the family background?
  A) The specific career paths of her great-grandparents.
  B) Information about other relatives living in Europe.
  C) Details about her earlier roots before recorded family history.
  D) The reasons why their parents chose to marry in London.
          `,

          type: "mcq",

          options: [
            "The specific career paths of her great-grandparents.",
            "Information about other relatives living in Europe.",
            "Details about her earlier roots before recorded family history.",
            "The reasons why their parents chose to marry in London."
          ],

          correctAnswer: 2,

          userAnswer: null,
        },

        {
          id: "1.2",

          title: "Task 1 - Item 2",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

2. What does Greta's great-grandfather seem to represent in the story?
  A) An example of someone who made a difference.
  B) A symbol of conflict between different cultures.
  C) A person who disconnected from their native region.
  D) A symbol of freedom for his former slave family on Nevis.
          `,

          type: "mcq",

          options: [
            "An example of someone who made a difference.",
            "A symbol of conflict between different cultures.",
            "A person who disconnected from their native region.",
            "A symbol of freedom for his former slave family on Nevis."
          ],

          correctAnswer: 0,

          userAnswer: null,
        },

        {
          id: "1.3",

          title: "Task 1 - Item 3",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

3. According to Dr Gaither, what often leads people to reflect on who they are?
  A) Social pressure to discover our ancestral roots and form an idea of self.
  B) Facing situations others highlight something unusual about them.
  C) Unexpected meetings with people form one's past.
  D) Advice from friends and family stories about one's ancestors.
          `,

          type: "mcq",

          options: [
            "Social pressure to discover our ancestral roots and form an idea of self.",
            "Facing situations others highlight something unusual about them.",
            "Unexpected meetings with people form one's past.",
            "Advice from friends and family stories about one's ancestors."
          ],

          correctAnswer: 1,

          userAnswer: null,
        },

        {
          id: "1.4",

          title: "Task 1 - Item 4",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

4. What does Dr. Gaither suggest about how people form a sense of who they are?
  A) It happens naturally without external influence.
  B) It is mostly shaped by media and entertainment.
  C) It depends entirely on family traditions.
  D) It involves both personal reflection and outside input.
          `,

          type: "mcq",

          options: [
            "It happens naturally without external influence.",
            "It is mostly shaped by media and entertainment.",
            "It depends entirely on family traditions.",
            "It involves both personal reflection and outside input."
          ],

          correctAnswer: 3,

          userAnswer: null,
        },

        {
          id: "1.5",

          title: "Task 1 - Item 5",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

5. What role did Greta's mother play in her early interest in creative expression?
  A) She discouraged her from pursuing reading and writing.
  B) She pushed her to focus on journalism as a more serious job.
  C) She supported her early development but didn't engage with her career.
  D) She enrolled her in music classes from a young age.
          `,

          type: "mcq",

          options: [
            "She discouraged her from pursuing reading and writing.",
            "She pushed her to focus on journalism as a more serious job.",
            "She supported her early development but didn't engage with her career.",
            "She enrolled her in music classes from a young age."
          ],

          correctAnswer: 2,

          userAnswer: null,
        },

        {
          id: "1.6",

          title: "Task 1 - Item 6",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

6. What realisation did Greta have after learning about her heritage?
  A) Her passion may have been shaped by past generations.
  B) Her ancestors left a lot of written heritage.
  C) Her ancestors were talented songwriters and singers.
  D) Her family background has little influence on personal interests.
          `,

          type: "mcq",

          options: [
            "Her passion may have been shaped by past generations.",
            "Her ancestors left a lot of written heritage.",
            "Her ancestors were talented songwriters and singers.",
            "Her family background has little influence on personal interests."
          ],

          correctAnswer: 0,

          userAnswer: null,
        },

        {
          id: "1.7",

          title: "Task 1 - Item 7",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

7. What does Greta suggest about her relatives from earlier generations?
  A) They would have been critical about her writing.
  B) They would have welcomed her songwriting skills.
  C) They might have discouraged her artistic expression.
  D) They would have appreciated her talents and abilities.
          `,

          type: "mcq",

          options: [
            "They would have been critical about her writing.",
            "They would have welcomed her songwriting skills.",
            "They might have discouraged her artistic expression.",
            "They would have appreciated her talents and abilities."
          ],

          correctAnswer: 3,

          userAnswer: null,
        },

        {
          id: "1.8",

          title: "Task 1 - Item 8",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

8. What does greta find unexpected about scientific views on racial categories?
  A) That they are based on genetic facts.
  B) That they are shaped mainly by biology.
  C) That they are not grounded in biological evidence.
  D) That they clearly explain inherited behaviour.
          `,

          type: "mcq",

          options: [
            "That they are based on genetic facts.",
            "That they are shaped mainly by biology.",
            "That they are not grounded in biological evidence.",
            "That they clearly explain inherited behaviour."
          ],

          correctAnswer: 2,

          userAnswer: null,
        },

        {
          id: "1.9",

          title: "Task 1 - Item 9",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

9. How might learning about their background change a person's view of themselves, according to Dr. West?
  A) They would stop doing things they used to enjoy.
  B) They might feel less isolated in their behavior.
  C) They would prefer to move to another country.
  D) They would be more interested in learning a new skill.
          `,

          type: "mcq",

          options: [
            "They would stop doing things they used to enjoy.",
            "They might feel less isolated in their behavior.",
            "They would prefer to move to another country.",
            "They would be more interested in learning a new skill."
          ],

          correctAnswer: 1,

          userAnswer: null,
        },

        {
          id: "1.10",

          title: "Task 1 - Item 10",

          prompt: `
| For items 1-10, read the passage below and choose option A, B, C or D which best fits
| according to the text.

# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

    I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepeneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all welldocumented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.
  
    So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "These include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."
  
    Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age I knew I wanted to be a journalist, I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written -- she's always showed zero interest in this core part of me.
  
    Discovering the Tikar peopleof Cameroon were known for their artistry and storytelling made me realise my deep-rooted loveof writing was grounded in something bigger than me. According to the Roots Revealed blog, many Tikar people were giftedin writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.
  
    Surely, finding and discovering your ancestral roots can bring a new way of thinking about your indentities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race -- it's a social construct. A research carried out by Dr Keon west suggests that generally, people are good at the things they practice, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cubin, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit to a dancer in a line of dancers."
  
    After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad to ever return. Shortly after taking that DNA test, I visisted Jamaica for the firsttime, finally able to piece together some parts of my and my mother's history.Of her life, I have fragments -- photos, stories, hearsay -- and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else i can grasp on to.

10. What did Greta hope to gain by traveling to Jamaica?
  A) A chance to meet and reconnect with distant relatives.
  B) A deeper connection to her family's background.
  C) A prospect of settling in Jamaica with her family.
  D) An opportunity to study Jamaican traditions.
          `,

          type: "mcq",

          options: [
            "A chance to meet and reconnect with distant relatives.",
            "A deeper connection to her family's background.",
            "A prospect of settling in Jamaica with her family.",
            "An opportunity to study Jamaican traditions."
          ],

          correctAnswer: 1,

          userAnswer: null,
        },

        {
          id: "2.0",

          title: "Task 2 - Item 0",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock

    Sleep is personal, and no single wake up device will suit everyone. Traditional alarms that blast you awake don't always align with your body's natural rythms. (1) ____. For me, this device has benefited my sleep-wake cycle more than any other product -- perhaps excluding my memory foam mattress.

    I'd heard of sunrise alarm clocks some time before but little did I suspect they could resolve my waking woes. So, here they are. (2) ____. The light interacts with our circadian rythms, as the sun does when it rises, so we wake up biologically prepared for the day.

    As a person interested in tech, I often review fascinating and useful gadhets,from electric heaters tosmart drinking fountains for cats. (3) ____. Sunrise alarm clocks soon proved to fall into this exclusive category.

    I've been a faithful user of sunrise alarm clocks for a year now. (4) ____. Instead of doing it abruptly to a jarring beep in a pitch-dark room, a sunrise alarmclock slowly and gradually lights up my space. The effect reminds me of the gentle feeling of waking up at dawn while camping in the middle of summer. (5) ____.

    Research backs up my personal experiences with sunrise alarm clocks. (6) ____. So using a sunrise alarm clock can be an easy but powerful way to regulate your body's circadian rhythm so you feel more rested during the day and more ready for sleep at night. (7) ____. No one doubts that.

    Any sunrise clock has individual settings. (8) ____. To wind down at night I do the whole process in reverse. (9) ____. Consistent bedtime and wakeup routines are a great way to help reset your body's sleep cycle and my sunrise clock is a huge part of mine!

    After using a sunrise alarm clock for a year, I've noticed I feel more alert in the mornings. (10) ____. It's been a small change that's made a big difference in how I start and end my day.

  _____________________________________________________________________

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Items 1-10 can be found on the next pages.
          `,

          type: "none",
          userAnswer: true,
        },

        {
          id: "2.1",

          title: "Task 2 - Item 1",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 1

    Sleep is personal, and no single wake up device will suit everyone. Traditional alarms that blast you awake don't always align with your body's natural rythms. (1) ____. For me, this device has benefited my sleep-wake cycle more than any other product -- perhaps excluding my memory foam mattress.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 1 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "G",

          userAnswer: null,
        },

        {
          id: "2.2",

          title: "Task 2 - Item 2",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 2

    I'd heard of sunrise alarm clocks some time before but little did I suspect they could resolve my waking woes. So, here they are. (2) ____. The light interacts with our circadian rythms, as the sun does when it rises, so we wake up biologically prepared for the day.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 2 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "C",

          userAnswer: null,
        },

        {
          id: "2.3",

          title: "Task 2 - Item 3",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 3

    As a person interested in tech, I often review fascinating and useful gadhets,from electric heaters tosmart drinking fountains for cats. (3) ____. Sunrise alarm clocks soon proved to fall into this exclusive category.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 3 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "K",

          userAnswer: null,
        },

        {
          id: "2.4",

          title: "Task 2 - Item 4",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 4

    I've been a faithful user of sunrise alarm clocks for a year now. (4) ____. Instead of doing it abruptly to a jarring beep in a pitch-dark room, a sunrise alarmclock slowly and gradually lights up my space. The effect reminds me of the gentle feeling of waking up at dawn while camping in the middle of summer. (5) ____.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 4 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "E",

          userAnswer: null,
        },

        {
          id: "2.5",

          title: "Task 2 - Item 5",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 4

    I've been a faithful user of sunrise alarm clocks for a year now. (4) ____. Instead of doing it abruptly to a jarring beep in a pitch-dark room, a sunrise alarmclock slowly and gradually lights up my space. The effect reminds me of the gentle feeling of waking up at dawn while camping in the middle of summer. (5) ____.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 5 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "I",

          userAnswer: null,
        },

        {
          id: "2.6",

          title: "Task 2 - Item 6",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 5

    Research backs up my personal experiences with sunrise alarm clocks. (6) ____. So using a sunrise alarm clock can be an easy but powerful way to regulate your body's circadian rhythm so you feel more rested during the day and more ready for sleep at night. (7) ____. No one doubts that.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 6 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "A",

          userAnswer: null,
        },

        {
          id: "2.7",

          title: "Task 2 - Item 7",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 5

    Research backs up my personal experiences with sunrise alarm clocks. (6) ____. So using a sunrise alarm clock can be an easy but powerful way to regulate your body's circadian rhythm so you feel more rested during the day and more ready for sleep at night. (7) ____. No one doubts that.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 7 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "H",

          userAnswer: null,
        },

        {
          id: "2.8",

          title: "Task 2 - Item 8",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 6

    Any sunrise clock has individual settings. (8) ____. To wind down at night I do the whole process in reverse. (9) ____. Consistent bedtime and wakeup routines are a great way to help reset your body's sleep cycle and my sunrise clock is a huge part of mine!

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 8 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "B",

          userAnswer: null,
        },

        {
          id: "2.9",

          title: "Task 2 - Item 9",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 6

    Any sunrise clock has individual settings. (8) ____. To wind down at night I do the whole process in reverse. (9) ____. Consistent bedtime and wakeup routines are a great way to help reset your body's sleep cycle and my sunrise clock is a huge part of mine!

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 9 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "J",

          userAnswer: null,
        },

        {
          id: "2.10",

          title: "Task 2 - Item 10",

          prompt: `
| For items 1-10, read the passage below and choose which of the sentences A-K fit into
| the numbered gaps in the text. There is one extra sentence which does not fit in any of
| the gaps.

# How I learned to love my alarm clock - Paragraph 7

    After using a sunrise alarm clock for a year, I've noticed I feel more alert in the mornings. (10) ____. It's been a small change that's made a big difference in how I start and end my day.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of colour schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen -- and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A health sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable -- but only a few of the products change my lifestyle in the long run.

Enter the capital letter of the sentence you chose for item 10 (e.g. "C").
          `,

          type: "short",

          correctAnswer: "F",

          userAnswer: null,
        },

      ],
    },

    {
      id: "use-of-english",

      title: "Use of English (60 min)",

      questions: [

        {
          id: "0",

          title: "Use of English (60 min)",

          prompt: `
You are now proceeding to the lexicogrammatical competency segment of the test.
The maximum recommended time of completion for this segment is 60 minutes.
You may earn up to 40 points in this segment.        

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI
          `,

          type: "none",
          userAnswer: true,
        },

        {
          id: "1.1",

          task: "uoe-1",

          title: "Task 1 - Item 1",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

-> 1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
          `,

          type: "short",

          correctAnswer: "having",

          userAnswer: null,
        },

        {
          id: "1.2",

          task: "uoe-1",

          title: "Task 1 - Item 2",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
-> 2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
          `,

          type: "short",

          correctAnswer: "not",

          userAnswer: null,
        },

        {
          id: "1.3",

          task: "uoe-1",

          title: "Task 1 - Item 3",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
-> 3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
          `,

          type: "short",

          correctAnswer: "with",

          userAnswer: null,
        },

        {
          id: "1.4",

          task: "uoe-1",

          title: "Task 1 - Item 4",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
-> 4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
          `,

          type: "short",

          correctAnswer: "so",

          userAnswer: null,
        },

        {
          id: "1.5",

          task: "uoe-1",

          title: "Task 1 - Item 5",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
-> 5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
          `,

          type: "short",

          correctAnswer: "its",

          userAnswer: null,
        },

        {
          id: "1.6",

          task: "uoe-1",

          title: "Task 1 - Item 6",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
-> 6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
          `,

          type: "short",

          correctAnswer: "V",

          userAnswer: null,
        },

        {
          id: "1.7",

          task: "uoe-1",

          title: "Task 1 - Item 7",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
-> 7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
          `,

          type: "short",

          correctAnswer: "being",

          userAnswer: null,
        },

        {
          id: "1.8",

          task: "uoe-1",

          title: "Task 1 - Item 8",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
-> 8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
          `,

          type: "short",

          correctAnswer: "by",

          userAnswer: null,
        },

        {
          id: "1.9",

          task: "uoe-1",

          title: "Task 1 - Item 9",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
-> 9. His stammer means he can hardly get a word out of, and the nation cringes with embarasmment.
          `,

          type: "short",

          correctAnswer: "of",

          userAnswer: null,
        },

        {
          id: "1.10",

          task: "uoe-1",

          title: "Task 1 - Item 10",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
9. His stammer means he can hardly get a word out of, and the nation cringes with embarasmment.
-> 10. His formidable father makes clear to him that this is a new media age. It's not just a matter of looking frightfully regal on a horse; the monarch has required to be able to master the radio microphone.
          `,

          type: "short",

          correctAnswer: "required",

          userAnswer: null,
        },

        {
          id: "1.11",

          task: "uoe-1",

          title: "Task 1 - Item 11",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
9. His stammer means he can hardly get a word out of, and the nation cringes with embarasmment.
10. His formidable father makes clear to him that this is a new media age. It's not just a matter of looking frightfully regal on a horse; the monarch has required to be able to master the radio microphone.
-> 11. The rest takes place between 1934 when his wife (Helena Bonham Carter) arranges for him appointment to see Logue, the unorthodox therapist, and shortly after the beginning of the war when he makes a crucial live broadcast to the world from Buckingham Palace.
          `,

          type: "short",

          correctAnswer: "appointment",

          userAnswer: null,
        },

        {
          id: "1.12",

          task: "uoe-1",

          title: "Task 1 - Item 12",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
9. His stammer means he can hardly get a word out of, and the nation cringes with embarasmment.
10. His formidable father makes clear to him that this is a new media age. It's not just a matter of looking frightfully regal on a horse; the monarch has required to be able to master the radio microphone.
11. The rest takes place between 1934 when his wife (Helena Bonham Carter) arranges for him appointment to see Logue, the unorthodox therapist, and shortly after the beginning of the war when he makes a crucial live broadcast to the world from Buckingham Palace.
-> 12. Across a great social gulf, they become friends, the king gaining confidence and humanity, deeply affected by the first commoner he's befriended.
          `,

          type: "short",

          correctAnswer: "V",

          userAnswer: null,
        },

        {
          id: "1.13",

          task: "uoe-1",

          title: "Task 1 - Item 13",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
9. His stammer means he can hardly get a word out of, and the nation cringes with embarasmment.
10. His formidable father makes clear to him that this is a new media age. It's not just a matter of looking frightfully regal on a horse; the monarch has required to be able to master the radio microphone.
11. The rest takes place between 1934 when his wife (Helena Bonham Carter) arranges for him appointment to see Logue, the unorthodox therapist, and shortly after the beginning of the war when he makes a crucial live broadcast to the world from Buckingham Palace.
12. Across a great social gulf, they become friends, the king gaining confidence and humanity, deeply affected by the first commoner he's befriended.
-> 13. Slowly, Bertie opens up to his new friend about his unhappy childhood, and doesn't notice how his speech is getting improving.
          `,

          type: "short",

          correctAnswer: "getting",

          userAnswer: null,
        },

        {
          id: "1.14",

          task: "uoe-1",

          title: "Task 1 - Item 14",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
9. His stammer means he can hardly get a word out of, and the nation cringes with embarasmment.
10. His formidable father makes clear to him that this is a new media age. It's not just a matter of looking frightfully regal on a horse; the monarch has required to be able to master the radio microphone.
11. The rest takes place between 1934 when his wife (Helena Bonham Carter) arranges for him appointment to see Logue, the unorthodox therapist, and shortly after the beginning of the war when he makes a crucial live broadcast to the world from Buckingham Palace.
12. Across a great social gulf, they become friends, the king gaining confidence and humanity, deeply affected by the first commoner he's befriended.
13. Slowly, Bertie opens up to his new friend about his unhappy childhood, and doesn't notice how his speech is getting improving.
-> 14. Not everyone's going to like this film: some may find it excessively royalist. Because George VI's talking cure is gripping.
          `,

          type: "short",

          correctAnswer: "Because",

          userAnswer: null,
        },

        {
          id: "1.15",

          task: "uoe-1",

          title: "Task 1 - Item 15",

          prompt: `
| For items 1-15, read the text below and look carefully at each line. Some of the lines
| are correct, and some have a word which should not be there.
| If a line is correct put a tick. Use letter "V" as a tick. If a line has a word which should
| not be there, write the word in a given space. There are two examples at the beginning
| (0 and 00). You must write the word as it is given.

Example:
0. "The King's Speech" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.
Answer: "V"
00. These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserable afflicted monarch, Geofferey Rush as the twinkly eyed speech coach and Helene Bonham Carter as the Queen.
Answer: "a"

# The King's Speech

1. The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.
2. Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subject; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;
3. the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their primeminister, Winston Churchill.
4. Although the filminvolves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.
5. The themes are courage, responsibility, and the necessity to place duty above general pleasure or its contentment.
6. The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.
7. Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.
8. It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.
9. His stammer means he can hardly get a word out of, and the nation cringes with embarasmment.
10. His formidable father makes clear to him that this is a new media age. It's not just a matter of looking frightfully regal on a horse; the monarch has required to be able to master the radio microphone.
11. The rest takes place between 1934 when his wife (Helena Bonham Carter) arranges for him appointment to see Logue, the unorthodox therapist, and shortly after the beginning of the war when he makes a crucial live broadcast to the world from Buckingham Palace.
12. Across a great social gulf, they become friends, the king gaining confidence and humanity, deeply affected by the first commoner he's befriended.
13. Slowly, Bertie opens up to his new friend about his unhappy childhood, and doesn't notice how his speech is getting improving.
14. Not everyone's going to like this film: some may find it excessively royalist. Because George VI's talking cure is gripping.
-> 15. Overall, the film is a major achievemtn, with Firth presenting us with a great profile in courage. He finds as many different aspects of slammering as the number of ways of photographing sand explored by Freddie Young in Lawrence of Arabia or John Seale in The English Patient. And as they did so, he deserves an Oscar.
          `,

          type: "short",

          correctAnswer: "so",

          userAnswer: null,
        },

        {
          id: "2.1",

          task: "uoe-2",

          title: "Task 2 - Item 1",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

1. There was a strong wind which caused the fire to spread quickly.
[so]
The fire ___ ___ ___ ___ ___ quickly but for a strong wind. (5 words)
          `,

          type: "short",

          correctAnswer: "would not have spread so",

          userAnswer: null,
        },

        {
          id: "2.2",

          task: "uoe-2",

          title: "Task 2 - Item 2",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

2. After dropping out of Harvard, he later became one of the richest men in the world.
[went]
After dropping out of Harvard, he ___ ___ ___ ___ one of the richest men in the world. (4 words)

Comment: the last word is not "be", however it is correct.
          `,

          type: "short",

          correctAnswer: "went on to become",

          userAnswer: null,
        },

        {
          id: "2.3",

          task: "uoe-2",

          title: "Task 2 - Item 3",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

3. I have some second thoughts about buying this dress; it does not look nice on me.
[regret]
I ___ ___ ___ this dress; it does not look nice on me. (3 words)
          `,

          type: "short",

          correctAnswer: "regret having bought",

          userAnswer: null,
        },

        {
          id: "2.4",

          task: "uoe-2",

          title: "Task 2 - Item 4",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

4. People say that the company had problems last year.
[said]
The company ___ ___ ___ ___ ___ plenty of problems last year. (5 words)
          `,

          type: "short",

          correctAnswer: "is said to have had",

          userAnswer: null,
        },

        {
          id: "2.5",

          task: "uoe-2",

          title: "Task 2 - Item 5",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

5. I'm trying to find someone with experience of looking after children.
[used]
I'm trying to find someone ___ ___ ___ ___ ___ after children. (5 words)

Comment: the first word is not "that", however it is correct.
          `,

          type: "short",

          correctAnswer: "who is used to looking",

          userAnswer: null,
        },

        {
          id: "2.6",

          task: "uoe-2",

          title: "Task 2 - Item 6",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

6. I'm afraid it will never stop snowing, it's infuriating.
[wish]
I ___ ___ ___ ___ snowing. (4 words)
          `,

          type: "short",

          correctAnswer: "wish it would stop",

          userAnswer: null,
        },

        {
          id: "2.7",

          task: "uoe-2",

          title: "Task 2 - Item 7",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

7. His finger was shot off in the war.
[had]
He ___ ___ ___ ___ off in the war. (4 words)
          `,

          type: "short",

          correctAnswer: "had his finger shot",

          userAnswer: null,
        },

        {
          id: "2.8",

          task: "uoe-2",

          title: "Task 2 - Item 8",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

8. Don't worry, the pain won't last for very long.
[wear]
Don't worry, the pain ___ ___ ___ after a while. (3 words)
          `,

          type: "short",

          correctAnswer: "will wear off",

          userAnswer: null,
        },

        {
          id: "2.9",

          task: "uoe-2",

          title: "Task 2 - Item 9",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

9. The operation made it possible for him to walk again.
[able]
Since the operation he ___ ___ ___ ___ ___ again. (5 words)

Comment: the second word is not "become", however it is correct.
          `,

          type: "short",

          correctAnswer: "has been able to walk",

          userAnswer: null,
        },

        {
          id: "2.10",

          task: "uoe-2",

          title: "Task 2 - Item 10",

          prompt: `
| For items 1-10, complete the second sentence so that it has a similar meaning to the
| first sentence, using the word given. Do not change the word given. Use from three to
| five words. Please mind both grammar and spelling. Do not use contractions. There is
| an example at the beginning (0).

Example: 0. The pool isn't deep enough to swim in.
[too]
The pool <is too shallow to> swim in.

10. I do not think she wants us to eat in her car.
[rather]
I think she ___ ___ ___ ___ ___ eat in her car (5 words)

Comment: the fourth word is not "let", however it is correct.
          `,

          type: "short",

          correctAnswer: "has been able to walk",

          userAnswer: null,
        },

        {
          id: "3.1",

          task: "uoe-3",

          title: "Task 3 - Item 1",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. [VIENNA] 
          `,

          type: "short",

          correctAnswer: "Viennese",

          userAnswer: null,
        },

        {
          id: "3.2",

          task: "uoe-3",

          title: "Task 3 - Item 2",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. [VARY]
          `,

          type: "short",

          correctAnswer: "variety",

          userAnswer: null,
        },

        {
          id: "3.3",

          task: "uoe-3",

          title: "Task 3 - Item 3",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. [DISPUTABLE]

Comment: the intended word doesn't begin with "u", however it is also correct.
          `,

          type: "short",

          correctAnswer: "indisputable",

          userAnswer: null,
        },

        {
          id: "3.4",

          task: "uoe-3",

          title: "Task 3 - Item 4",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ____, I would probably be a musician," he was quoted as saying, "I often think in music. I live my daydream in music. I see my life in terms of music... I get most joy in life out of music." [PHYSICS]
          `,

          type: "short",

          correctAnswer: "physicist",

          userAnswer: null,
        },

        {
          id: "3.5",

          task: "uoe-3",

          title: "Task 3 - Item 5",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ____, I would probably be a musician," he was quoted as saying, "I often think in music. I live my daydream in music. I see my life in terms of music... I get most joy in life out of music." Now there's a chance to explore the link between music and physics as (5) ____ by Einstein. The violinist Jack Liebeck has teamed up with Brian Foster, Professor of Experimental Physics, for The Music of the Spheres, a lecture and a recital. [EXAMPLE]
          `,

          type: "short",

          correctAnswer: "exemplified",

          userAnswer: null,
        },

        {
          id: "3.6",

          task: "uoe-3",

          title: "Task 3 - Item 6",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ____, I would probably be a musician," he was quoted as saying, "I often think in music. I live my daydream in music. I see my life in terms of music... I get most joy in life out of music." Now there's a chance to explore the link between music and physics as (5) ____ by Einstein. The violinist Jack Liebeck has teamed up with Brian Foster, Professor of Experimental Physics, for The Music of the Spheres, a lecture and a recital. Einstein used music to clear his mind while it was twised up with all these tortuous concepts. It would help him to stand back a little from the problem and (6) ____ his thinking. [CRYSTAL]

Comment: use British spelling (s > z)
          `,

          type: "short",

          correctAnswer: "cristallise",

          userAnswer: null,
        },

        {
          id: "3.7",

          task: "uoe-3",

          title: "Task 3 - Item 7",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ____, I would probably be a musician," he was quoted as saying, "I often think in music. I live my daydream in music. I see my life in terms of music... I get most joy in life out of music." Now there's a chance to explore the link between music and physics as (5) ____ by Einstein. The violinist Jack Liebeck has teamed up with Brian Foster, Professor of Experimental Physics, for The Music of the Spheres, a lecture and a recital. Einstein used music to clear his mind while it was twised up with all these tortuous concepts. It would help him to stand back a little from the problem and (6) ____ his thinking. Playing music opens (7) ____ pathways that otherwise might not open. It makes cross-references between different areas of the brain that might not connect so readily without it. [NEURON]

Comment: the word doesn't have 8 letters and it doesn't end in a "c", however those words are also correct.
          `,

          type: "short",

          correctAnswer: "cristallise",

          userAnswer: null,
        },

        {
          id: "3.8",

          task: "uoe-3",

          title: "Task 3 - Item 8",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ____, I would probably be a musician," he was quoted as saying, "I often think in music. I live my daydream in music. I see my life in terms of music... I get most joy in life out of music." Now there's a chance to explore the link between music and physics as (5) ____ by Einstein. The violinist Jack Liebeck has teamed up with Brian Foster, Professor of Experimental Physics, for The Music of the Spheres, a lecture and a recital. Einstein used music to clear his mind while it was twised up with all these tortuous concepts. It would help him to stand back a little from the problem and (6) ____ his thinking. Playing music opens (7) ____ pathways that otherwise might not open. It makes cross-references between different areas of the brain that might not connect so readily without it. The discoverer of the theory of general (8) ____ attempted at unifying physics, to explain apparently disparate elements within the same framework. [RELATIVE]
          `,

          type: "short",

          correctAnswer: "relativity",

          userAnswer: null,
        },

        {
          id: "3.9",

          task: "uoe-3",

          title: "Task 3 - Item 9",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ____, I would probably be a musician," he was quoted as saying, "I often think in music. I live my daydream in music. I see my life in terms of music... I get most joy in life out of music." Now there's a chance to explore the link between music and physics as (5) ____ by Einstein. The violinist Jack Liebeck has teamed up with Brian Foster, Professor of Experimental Physics, for The Music of the Spheres, a lecture and a recital. Einstein used music to clear his mind while it was twised up with all these tortuous concepts. It would help him to stand back a little from the problem and (6) ____ his thinking. Playing music opens (7) ____ pathways that otherwise might not open. It makes cross-references between different areas of the brain that might not connect so readily without it. The discoverer of the theory of general (8) ____ attempted at unifying physics, to explain apparently disparate elements within the same framework. Beauty was paramount in Einstein's concept of the universe - (9)  ____ not least by the inner unity he found in the music of Bach and Mozart. [INSPIRATION]
          `,

          type: "short",

          correctAnswer: "inspired",

          userAnswer: null,
        },

        {
          id: "3.10",

          task: "uoe-3",

          title: "Task 3 - Item 10",

          prompt: `
| For items 1-10 read the text below. Use the word given in capitals at the end of each
| line to form a new word that fits in the space in the same line. There is an example at the
| beginning (0).

Example:
0. Einstein sensed the secrets of the (0) ____ in music. [UNIVERSAL]
Answer: "universe"

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ____ violinist. Einstein went wrong. "You know, Albert," said Kreisler "your trouble is that you can't count." It's a tale told in a (2) ____ of permutations. But what's (3) ____ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ____, I would probably be a musician," he was quoted as saying, "I often think in music. I live my daydream in music. I see my life in terms of music... I get most joy in life out of music." Now there's a chance to explore the link between music and physics as (5) ____ by Einstein. The violinist Jack Liebeck has teamed up with Brian Foster, Professor of Experimental Physics, for The Music of the Spheres, a lecture and a recital. Einstein used music to clear his mind while it was twised up with all these tortuous concepts. It would help him to stand back a little from the problem and (6) ____ his thinking. Playing music opens (7) ____ pathways that otherwise might not open. It makes cross-references between different areas of the brain that might not connect so readily without it. The discoverer of the theory of general (8) ____ attempted at unifying physics, to explain apparently disparate elements within the same framework. Beauty was paramount in Einstein's concept of the universe - (9)  ____ not least by the inner unity he found in the music of Bach and Mozart. We hear so much on the radio and TV of politicians stressing the importance of the three Rs, but it might be more (10) ____ if all kids learned to play a musical instrument. It would focus their brains in a much better way. [PRODUCE]
          `,

          type: "short",

          correctAnswer: "productive",

          userAnswer: null,
        },


        {
          id: "2.43",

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

export default municipal2025;