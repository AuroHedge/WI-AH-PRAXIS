import type { Paper } from "../../types/paper";

import {
  choices,
  correction,
  intro,
  matching,
  transformations,
  trueFalse,
  wordFormation,
  writing,
} from "./authoring";

/**
 * Муниципальный этап ВсОШ 2024–2025, 10–11 классы.
 *
 * One year behind the library's 2025–2026 set, and a completely separate paper:
 * the listening talk is about Amelia Earhart, the reading passages are about
 * talking to strangers and Tsvetaeva's apple pie, and the Use of English is a
 * conversation-skills article. 100 points, 180 minutes.
 *
 * The listening recording is not shipped yet, so both tasks point at
 * `municipal-2024-10-11/listening-1`; until the MP3 lands the slot renders the
 * quiet "file not added" card rather than a dead player.
 */
const municipal2024: Paper = {
  id: "municipal-2024-10-11",

  title: "Муниципальный этап ВсОШ",

  year: 2024,

  level: "10–11 классы",

  duration: 180,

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
You may earn up to 15 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        ...trueFalse(
          {
            prefix: "1",
            task: "listening-1",
            title: "Task 1",
            audioFile: "municipal-2024-10-11/listening-1",
            instructions: `For items 1–10 listen to a talk about a woman pilot and decide whether the statements are TRUE or FALSE according to the text you hear. You will hear the text twice.`,
          },
          [
            {
              text: "The speaker outlined his talk.",
              answer: true,
            },
            {
              text: "Amelia Earhart moved to Chicago as soon as her father was given the sack.",
              answer: true,
            },
            {
              text: "Amelia Earhart graduated from Columbia University in 1920.",
              answer: false,
            },
            {
              text: "Amelia's parents in California bought her first plane.",
              answer: false,
            },
            {
              text: "After setting a world record Amelia Earhart was employed as a social worker.",
              answer: true,
            },
            {
              text: "Amelia Earhart is famous for being the only woman to fly solo non-stop across the Atlantic.",
              answer: false,
            },
            {
              text: "Before flying across the Atlantic Amelia Earhart used to write articles.",
              answer: true,
            },
            {
              text: "The only reason that prevented Amelia Earhart from flying to Paris was unfavourable weather conditions.",
              answer: false,
            },
            {
              text: "After circumnavigating the world in 1937, Amelia Earhart published two books.",
              answer: false,
            },
            {
              text: "Amelia Earhart was awarded by American and French governments.",
              answer: true,
            },
          ]
        ),

        ...choices(
          {
            prefix: "2",
            task: "listening-2",
            title: "Task 2",
            start: 11,
            // One recording covers the whole segment: both tasks are answered
            // from the same talk.
            audioFile: "municipal-2024-10-11/listening-1",
            instructions: `For items 11–15 listen to a conversation between the manager of the fashion department and Chloe, a new salesperson. Choose the correct answer (A, B or C). You will hear the text only once.`,
          },
          [
            {
              stem: "During her first week at the store Chloe managed to",
              options: [
                "deal with plenty of customers.",
                "deal with a few difficult customers.",
                "deal with hardly any other trainees.",
              ],
              answer: 1,
            },
            {
              stem: "The manager thinks the best sales people",
              options: [
                "are more than just fashion experts.",
                "should answer questions about their section only.",
                "are able to sell cosmetics and jewelry.",
              ],
              answer: 0,
            },
            {
              stem: "The sales staff at the department",
              options: [
                "have to wear uniform.",
                "are obliged to wear designer labels.",
                "can be models for the store fashions.",
              ],
              answer: 2,
            },
            {
              stem: "Which advice is NOT given to Chloe?",
              options: [
                "Find out about other departments in the store.",
                "Pressurise customers to buy something.",
                "Give customers a lot of attention.",
              ],
              answer: 1,
            },
            {
              stem: "What is NOT TRUE about Chloe?",
              options: [
                "She is the right person for sales.",
                "She has little sales experience.",
                "She isn't grateful to the manager for the advice.",
              ],
              answer: 2,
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

      title: "Reading (45 min)",

      questions: [
        intro(
          "0",
          "Reading (45 min)",
          `You are now proceeding to the reading comprehension segment of the test.
The maximum recommended time of completion for this segment is 45 minutes.
You may earn up to 20 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        ...choices(
          {
            prefix: "1",
            task: "reading-1",
            title: "Task 1",
            instructions: `For items 1–10, read the passage below and choose the option which best fits according to the text.`,
            context: `# The openness of talking to strangers
## Catherine Carr shares her experience of talking to strangers

You may be surprised to learn that one of my ideas of top entertainment is to people-watch. You'll find me at it in cafés, bars, on trains. The only thing that can beat it is to take the extra step and strike up a conversation. Not the party kind one. I prefer the bigger sort, with feelings and explanations of passions, maybe with a bit of childhood thrown in.

Early on in my career as a radio reporter, this preference for the personal over the professional was obvious. I didn't make the greatest of newshounds, as I was often completely diverted by the lives which surrounded the headline. Often, after switching off the recorder, instead of hurrying back to file my piece, I ended up chatting some more and more.

Some time later, I moved to Colchester and started recording my podcast, *Where Are You Going?* Its concept is simple: I potter around any location talking to strangers and asking them that question. The answers are sometimes funny, sometimes surprising, tragic or shocking. Occasionally they take your breath away. On one single sunny day, for instance, I recorded interviews with an artist in a fluffy orange cardigan, a pair of retired special needs teachers on their way to buy ice-creams, and a trio of Iranian refugees.

Or, I remember a hot September lunchtime, when I started talking to a man I have never met before. He was on the way to Boots and he told me he'd been married for years and was currently waiting for a hip replacement. He played in a rock band that performed all over Essex. He then told me how his Italian father had met his English mother. His parents' marriage was a happy one and the story was precious to him. He told me about his trips to Tuscany and lovely meetings he had with the Italian relatives.

This September, the podcast won an award at the British Podcast Awards and lots of listeners tell us they have found a blueprint for creating connections of their own, understanding it can be quite possible to talk to people you don't know and share a little of each other's lives.

In his fascinating book *Hello, Stranger* writer William Buckingham writes that there is something freeing and comfortable in talking to strangers, in the possibilities they bring. Strangers are unentangled in our worlds and lives and this lack can lighten our own burden. This is why strangers can unexpectedly become confidants.” He says that strangers often trade the most surprising revelations and confidences as there's little chance of ever seeing each other again.

At the beginning, I assumed lots of people would wave me away or tell me not to invade their privacy, or just be baffled by the whole idea of me asking: “Where are you going?” But the vast majority do not and aren't. People seem to want to talk and very often about really important things.

Gina, a friend of mine, who is a psychotherapist, was less surprised that people opened up in this way. In her experience, people in therapy often blurt out the most vulnerable and important thing just as the hour's session is ending. She explained that it's a safe window of time, after which they leave the room and there is no comeback.

The few minutes I spend with people I talk to are perhaps a cross between the confessional described by Buckingham and the last few ticks of the clock in the therapy room. Interviewees are always anonymous and – after we chat – we go our separate ways. Even though the conversation can become intimate very quickly, it is also only a brief moment shared, which then sort of closes up behind us.

In the time since I started asking strangers where they are going, the world has changed, politics has become more divisive and spaces to talk openly feel rarer. A lot of interactions take place online and – as we all know – can become angry pretty quickly. So I'm always expecting the people I approach to reflect that – and to be hostile to the idea of talking to a stranger about things that really matter to them. But instead, I keep finding the opposite. People are as open as ever and – post pandemic – even more keen for connection.`,
          },
          [
            {
              stem: "Catherine's two main passions are",
              options: [
                "watching people and imagining what their lives are like.",
                "observing strangers and initiating conversations with them.",
                "looking at people from a café or train window.",
                "going to cafes and talking to people in public transport.",
              ],
              answer: 1,
            },
            {
              stem: "What is TRUE about Catherine's job at the radio station?",
              options: [
                "She was one of the top newsmakers at the time.",
                "She worked overtime by making long interviews.",
                "She set her own interests above professional ones.",
                "She efficiently emailed interviews after completing them.",
              ],
              answer: 2,
            },
            {
              stem: "The main concept of Catherine's podcast is",
              options: [
                "to choose respondents meticulously.",
                "to talk to strange and unconventional people.",
                "to talk to random people anywhere.",
                "to record exceptional life stories.",
              ],
              answer: 2,
            },
            {
              stem: "The man who Catherine talked to at lunchtime shared",
              options: [
                "his background and family history.",
                "his failing health and unhappy marriage.",
                "his wish to reconnect with his Italian roots.",
                "his band's successes all over the country.",
              ],
              answer: 0,
            },
            {
              stem: "Listeners of the podcast shared the opinion that the programme",
              options: [
                "let them become more open and communicative.",
                "helped them understand other people better.",
                "inspired them to start their own podcasts.",
                "laid out a plan for how to start talking to strangers.",
              ],
              answer: 3,
            },
            {
              stem: "William Buckingham writes that while talking to strangers, people",
              options: [
                "try to sound light and unaffected.",
                "tend to share their personal secrets.",
                "feel free to tangle and argue with them.",
                "aim to get feedback from their conversation partner.",
              ],
              answer: 1,
            },
            {
              stem: "After starting her podcast Catherine understood that",
              options: [
                "her worst fears became reality.",
                "her question put many people off.",
                "people were protective of their private lives.",
                "many people were keen to answer her question.",
              ],
              answer: 3,
            },
            {
              stem: "According to Catherine's friend Gina, people",
              options: [
                "tend to share most at the last minute.",
                "feel vulnerable when you ask them a lot of questions.",
                "feel safer when talking to a psychotherapist.",
                "open up to strangers more easily.",
              ],
              answer: 0,
            },
            {
              stem: "Catherine thinks that her podcast",
              options: [
                "is more therapeutic than a psychotherapy session.",
                "is way different from what Buckingham describes.",
                "is a mix of both approaches and descriptions.",
                "is more intimate and confessional than both approaches.",
              ],
              answer: 2,
            },
            {
              stem: "Catherine realises that alongside the world changes people",
              options: [
                "prefer to talk online and do it less openly.",
                "are communicative and still eager to talk.",
                "are more hostile when talking offline.",
                "get more angered by her question.",
              ],
              answer: 1,
            },
          ]
        ),

        ...matching(
          {
            prefix: "2",
            task: "reading-2",
            title: "Task 2",
            instructions: `For items 1–10, choose which of the sentences A–K fit into the numbered gaps. There is one extra sentence.`,
            context: `# Tsvetaeva apple pie

Tsvetaeva apple pie (tsvetaevski pirog) is a neat little dessert familiar to both Russian home bakers and poetry lovers. (1) ____.

One of the unofficial stories has it that the pie was loved by the family of Marina Tsvetaeva and often baked and served by Marina and her sister Anastasia at tea time, when they were young ladies and spent their holidays and summers at a dacha in Tarusa with relatives and closest friends. (2) ____.

In reality, there is no paper trail to confirm this story. (3) ____. She admitted she was generally hopeless and awful at cooking and housekeeping, too. (4) ____.

In her memoirs, Anastasia recalls a large cozy garden with apple trees and a veranda. (5) ____. Indeed, sour cream was and is the most important ingredient of the pie, along with apples.

(6) ____. That is why Russian fans of Tsvetaeva's poetry usually celebrate her birthday by making her favorite apple pie.

(7) ____. In fact, adding sour cream into the dough makes the piecrust tenderer and richer in taste. And the same goes with the filling. Some say that sour cream is a good Slavic alternative to cream cheese. (8) ____.

The best apple varieties for Tsvetaeva apple pie are Antonovka or Bogatyr, which can be picked in late autumn. (9) ____. Although the traditional version of the pie calls for apples, sour cream base also goes perfectly with lots of other fruits and especially berries. So why not try adding strawberries into the recipe, the most summerish berries?

The pie is equally delicious when served warm or cooled. (10) ____. Enjoy a slice with a cup of black tea!

# Sentences:

A) It gives desserts a very similar signature sourish hint with a unique creamy consistency.

B) The latter would often say the pies were so good, with sweet filling (or ‘zalivka’) and contrasting tang from the apples, that the recipe spread across the country bearing Marina's name.

C) Today, the peculiarity of the pie still lies in its delicate sour cream dough.

D) Marina Tsvetaeva herself was born on one of those apple-scented October days, when the sky is motionless and fallen leaves are blanketed by the first frosty fog.

E) According to another theory, which sounds more plausible, the pie came from the Tsvetaevs' neighbors.

F) Some say that chilling it in the fridge for 3-5 hours makes it even tenderer and creamier in texture.

G) It is unclear how it came to be associated with Marina Tsvetaeva, a famous poetess, incredibly talented and rebellious, living in the early twentieth century Russia.

H) In addition to the traditional recipe with apples, there are also more other variants with fruit and berry fillings, like pears and strawberries.

I) There would always be a samovar on the ready and the table would be laid with sweet pies made with delicious sour cream.

J) These have a slightly sour taste, which goes so well with the thin shortcrust pastry and delicate sour cream based filling.

K) By Marina's own admission, she could only write poetry and was completely useless in the kitchen.`,
          },
          ["G", "B", "K", "E", "I", "D", "C", "A", "J", "F"].map(
            (answer) => ({ answer })
          )
        ),
      ],
    },

    /* ---------------------------------------------------------------- */
    /* USE OF ENGLISH                                                    */
    /* ---------------------------------------------------------------- */
    {
      id: "use-of-english",

      title: "Use of English (60 min)",

      questions: [
        intro(
          "0",
          "Use of English (60 min)",
          `You are now proceeding to the lexicogrammatical competency segment of the test.
The maximum recommended time of completion for this segment is 60 minutes.
You may earn up to 45 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        /* Task 1 — line correction */
        ...correction(
          {
            prefix: "1",
            task: "uoe-1",
            title: "Task 1",
            context: "# How can I improve my conversation skills?",
            instructions: `Some lines are correct (put "V"), some have a word which should NOT be there (write the word).
If a line is correct, put a tick. Use letter "V" as a tick. If a line has a word which should not be there, write the word in a given space. There are two examples at the beginning (0 and 00). You must write the word as it is given.`,
          },
          [
            {
              text: "If I will try to initiate a conversation, for example by complimenting someone on their obviously expensive camera, they will initially respond but after about 60 seconds turn away as soon as they realise that I am “trying to make conversation”.",
              answer: "will",
            },
            {
              text: "On the other one hand, I am able to express myself very well in writing. Even more paradoxically I make a good living as a translator (in written form), translating from various European languages.",
              answer: "one",
            },
            {
              text: "Partly this is because I take a very analytical approach to language and so I am able to dig too deep into the meaning of what the writer is trying to convey.",
              answer: "too",
            },
            {
              text: "I also get along very well with animals, using a body language. For instance, I can get dogs to follow me around, walk to heel, sit or lie down merely by using gestures.",
              answer: "a",
            },
            {
              text: "But it would be far nice to take my conversational skills a little bit higher. Any tips?",
              answer: "far",
            },
            {
              text: "Some people are being stuck on transmit (“rambling”) and think talking about themselves is good chat. Some think interrogating the other person is the way to go. But conversation is the turning together of two people. A lot of people mistake talking for conversation.",
              answer: "being",
            },
            {
              text: "I wouldn't necessarily always blame yourself either; a fruitful conversation does it require input from two people, not just one left doing the heavy lifting.",
              answer: "it",
            },
            {
              text: "I went to psychotherapist and skilled conversationalist Chris Mills with whom I did a podcast on the art of listening which is a great bedrock of conversation.",
              answer: "V",
            },
            {
              text: "Mills pondered on at “the difference between small talk and delivering factual information. The fundamental for a conversation to be successful is that it has to make emotional contact and a list of facts (“croissant and coffee”) on their own won't do that. It has to have emotional zing.”",
              answer: "at",
            },
            {
              text: "So to layer on what you already do you could add, “the croissants look great – do you make them here?” or “this coffee hits the spot, what a blend is it?”",
              answer: "a",
            },
            {
              text: "These things won't trigger a massive conversation because baristas often have a queue to serve over, but they are stepping stones and good practice points.",
              answer: "over",
            },
            {
              text: "We also have had to be realistic about how far some conversations, in certain settings, can go. I think it's entirely realistic that after 60 seconds someone will call time on talking about a camera. Even the most skilled conversationalist would struggle.",
              answer: "had",
            },
            {
              text: "That said by some people need fewer triggers. Some spill more slowly. Being interested and curious – which you clearly are – is a great springboard for conversation; we are after all hard-wired for connection.",
              answer: "by",
            },
            {
              text: "“To have a conversation you have to be able to imagine how what you're saying is going to land with the other person. And that takes after empathy,” says Mills. Observation is also a great tool for conversation: just hearing what others talk about. There's a reason talking about the weather is a stalwart in so many countries. It's a connection, it's non-committal, it's not too personal and you can test the water with the other person.",
              answer: "after",
            },
            {
              text: "But like I am said, you have to be realistic. Some conversations will never go beyond a few exchanges. Listen carefully to what people are saying and instead of facts maybe think about feelings. So if someone says, “We're going on holiday to X” try something like “have you ever been before? Are you excited about going?” Good luck!",
              answer: "am",
            },
          ],
          [
            {
              text: "I'm ignored when I try to chat to people. How do you do conversation? I don't understand how it works. I can only ever communicate factual information such as “A coffee and a croissant, please.”",
              answer: "V",
            },
            {
              text: "Other people seem to rattle on about anything and everything, constantly jumping from one topic to another, but I can never follow. If I ever feel that I have something to contribute and try to join in they simply ignore me or change the latter subject.",
              answer: "latter",
            },
          ]
        ),

        /* Task 2 — sentence transformation */
        ...transformations(
          {
            prefix: "2",
            task: "uoe-2",
            title: "Task 2",
            start: 19,
            instructions: `Complete the second sentence so that it has a similar meaning, using the word given. Use from three to five words. Do not use short forms.`,
            example: {
              original: "The pool isn't deep enough to swim in.",
              cue: "too",
              target: "The pool <is too shallow to> swim in.",
            },
          },
          [
            {
              original:
                "Lisa met her friends at her favourite restaurant, Milanos, yesterday.",
              cue: "whose",
              target:
                "Lisa, ______ ______ ______ ______ Milanos, met her friends there yesterday.",
              words: 4,
              answer: "whose favourite restaurant is",
              accept: ["whose favorite restaurant is"],
            },
            {
              original:
                "The waitress told Ben he could take anything from the salad bar.",
              cue: "help",
              target: "“______ ______ ______ the salad bar,” the waitress said.",
              words: 3,
              answer: "Help yourself to",
            },
            {
              original: "Despite all difficulties, he managed to win the race.",
              cue: "odds",
              target: "______ ______ ______ , he managed to win the race.",
              words: 3,
              answer: "Against all odds",
            },
            {
              original: "James arranged for his luggage to be flown home.",
              cue: "had",
              target: "James ______ ______ ______ ______ home.",
              words: 4,
              answer: "had his luggage flown",
            },
            {
              original:
                "We didn't stay long at the party because it was very noisy.",
              cue: "so",
              target:
                "If there ______ ______ ______ ______ ______ noise, we might have stayed longer at the party.",
              words: 5,
              answer: "had not been so much",
            },
            {
              original:
                "The number of people applying for university grants fell last year.",
              cue: "fall",
              target:
                "There ______ ______ ______ ______ ______ number of people applying for university grants last year.",
              words: 5,
              answer: "was a fall in the",
            },
            {
              original:
                "Would you mind helping me carry this heavy box to the car?",
              cue: "grateful",
              target:
                "This box is really heavy so I ______ ______ ______ ______ you could help me carry it to the car.",
              words: 4,
              answer: "would be grateful if",
            },
            {
              original: "“Excuse me madam, but is this your bag?” the policeman asked.",
              cue: "belong",
              target:
                "“Excuse me madam, but ______ ______ ______ ______ ______ you?” the policeman asked.",
              words: 5,
              answer: "does this bag belong to",
            },
            {
              original:
                "The man claimed that he had been nowhere near the factory at the time of the break-in.",
              cue: "to",
              target:
                "The man claimed ______ ______ ______ ______ anywhere near the factory at the time of the break-in.",
              words: 4,
              answer: "not to have been",
            },
            {
              original:
                "Trevor found it very difficult to persuade his boss to give him a pay rise.",
              cue: "difficulty",
              target:
                "Trevor ______ ______ ______ ______ ______ his boss to give him a pay rise.",
              words: 5,
              answer: "had great difficulty in persuading",
              accept: ["had such great difficulty persuading"],
            },
          ]
        ),

        /* Task 3 — word formation */
        ...wordFormation(
          {
            prefix: "3",
            task: "uoe-3",
            title: "Task 3",
            context: `# The price of a private education

(1) ______ my childhood, I was acutely aware that they struggled to keep up with the fees and was very conscious that my dad was working in horrendous conditions in dangerous parts of the world for my sake.

I turned out to be utterly (2) ______ and was encouraged by the school to pursue a career in the arts (rather than the traditional medicine, law or Stem subjects). This disappointed my dad and made my mum very anxious.

A little over a decade since leaving school, working in the arts has shattered me. I'm hyper-aware of the privileged position private school put me in, and the worlds it opened up culturally, but now I am trying to find a way out to something more financially and mentally (3) ______.

My dad is not fit enough to work, (4) ______ with no pension, and I am terrified I can't support my parents as they age because of the path I chose at 17. My dad still regularly jokes that I was “expensive”, but I now feel like a failed investment. I have extremely low self-esteem.

I loved my job, but even my parents aside, I couldn't afford to stay in it. The (5) ______ of accumulated private school fees and my student loans has left a cloud of debt looming over my head.

How do I reconcile with this guilt? I'm sure your parents were trying to do their best but (6) ______ reminding you of that is corrosive and self-defeating.

It wasn't about seeing who you really are either, or understanding that academic (7) ______ doesn't always lead to happiness. In fact it rarely seems to if it's the sole aim.

What does lead to internal happiness is seeing ourselves reflected back by the people we love, and being accepted for who we are, (8) ______ that is.

What you really need is self-acceptance. It's a (9) ______ lesson, as an adult child, to learn you can be angry with your parents, resent them, appreciate them, and love them all at the same time.

You are not a failed investment because you were never invested in. Your parents' (10) ______ were.`,
            instructions: `Use the word given in capitals at the end of each line to form a new word that fits in the space in the same line. There is an example at the beginning (0).`,
            example: {
              sentence:
                "When I was 11, my parents decided to send me to a private school. However, it was very difficult for them to afford it: my dad was from a working-class background and it was an “(0) ______”.",
              cue: "INVEST",
              answer: "investment",
            },
          },
          [
            { cue: "THROUGH", answer: "Throughout" },
            {
              cue: "ACADEMIC",
              answer: "non-academic",
              accept: ["unacademic"],
            },
            { cue: "SUSTAIN", answer: "sustainable" },
            { cue: "EMPLOY", answer: "unemployed" },
            { cue: "COMBINE", answer: "combination" },
            { cue: "CONSTANT", answer: "constantly" },
            { cue: "ACHIEVE", answer: "achievement" },
            { cue: "EVER", answer: "whatever" },
            { cue: "VALUE", answer: "valuable" },
            { cue: "EXPECT", answer: "expectations" },
          ]
        ),

        /* Task 4 — matching */
        ...matching(
          {
            prefix: "4",
            task: "uoe-4",
            title: "Task 4",
            instructions: `Match items 1–10 to the phenomena A–N. There are some extra phenomena which do not match.`,
            context: `A) It was the first major civil engineering work of Isambard Kingdom Brunel, an engineering genius and innovator. In 1833 the 27-year-old engineer was chosen to superintend the construction of the Bristol-London part, which would retain until consolidation into the nationwide system in 1948. It was the first major civil engineering work to be designed, directed, and completed by Brunel.

B) He was сhancellor to Henry II of England and then аrchbishop of Canterbury. He repeatedly clashed with his sovereign over the relationship between the Crown and Church. He was murdered in Canterbury Cathedral. He is sometimes referred to as Saint Thomas of Canterbury.

C) a network of houses and other places that a group of people in the US used to illegally help slaves to become free by helping them to escape to the northern US and Canada in the period before the Civil War

D) an accomplished cavalry commander, then head of Parliament's New Model Army, and finally Lord Protector of England, Scotland, and Ireland. The latter title was awarded to him for life after the bloody conclusion of the English Civil Wars and the execution of King Charles I of England.

E) an area where the air pressure is very low

F) some school teachers' humorous rhyme of Henry VIII's record number of wives

G) a Bavarian immigrant who arrived in San Francisco in 1850 during the Gold Rush, bringing dry goods for sale to miners. Hearing of the miners' need for durable pants, he hired a tailor to make garments out of tent canvas.

H) the Vikings

I) the Romans

J) some school teachers' humorous rhyme of Charles I Stuart's wives

K) From his laboratories emanated the phonograph, the carbon-button transmitter for the telephone speaker and microphone, the incandescent lamp, the first commercial electric light and power system, an experimental electric railroad, and key elements of motion-picture apparatus.

L) It lasted from 1929 to 1941 and was a severe economic downturn caused by an overextended stock market and a drought that struck the South of the country. Despite the government's help, it was the increased production needed for World War II that finally ended it.

M) He was Lord Chancellor to Henry VIII of England who was executed for his refusal to endorse Henry's break of the Church in England from the Catholic Church in Rome. His most famous work today being Utopia which includes a philosophical description of an ideal society set on an island.

N) not having a problem or difficulty any longer`,
          },
          [
            { label: "Oliver Cromwell", answer: "D" },
            {
              label:
                "But ______ came with a heavy hand, And bridged and roaded and ruled the land…. R. Kipling",
              answer: "I",
            },
            { label: "Thomas Edison", answer: "K" },
            { label: "The Great Depression", answer: "L" },
            { label: "Levi Strauss", answer: "G" },
            { label: "out of the woods", answer: "N" },
            {
              label: "1) divorced, 2) beheaded, 3) died, 4) divorced, 5) beheaded, 6) survived.",
              answer: "F",
            },
            { label: "Underground Railroad", answer: "C" },
            { label: "Sir Thomas More", answer: "M" },
            { label: "The Great Western Railroad", answer: "A" },
          ]
        ),
      ],
    },

    /* ---------------------------------------------------------------- */
    /* WRITING                                                           */
    /* ---------------------------------------------------------------- */
    {
      id: "writing",

      title: "Writing (60 min)",

      questions: [
        intro(
          "0",
          "Writing (60 min)",
          `You are now proceeding to the writing segment of the test.
The maximum recommended time of completion for this segment is 60 minutes.
You may earn up to 20 points in this segment.

© Материалы принадлежат vos.olympiada.ru
Доступны в тренажёре на Praxis благодаря OPRI`
        ),

        writing(
          "1",
          "Writing - Story",
          `You see the following notice in an English youth magazine and decide to send your story.

# Stories Wanted

Write a story for our magazine. The story must begin with the sentence:

*Anita had just arrived at her house when she realized she didn't have her keys.*

The story must have a title and must include:

• a neighbour
• a dog

Write 200–250 words (the title is included in the word count).`
        ),
      ],
    },
  ],
};

export default municipal2024;
