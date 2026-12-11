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
 * Муниципальный этап ВсОШ 2024–2025, 9 класс.
 *
 * A separate paper from the 10–11 set: the listening talk is about Thor
 * Heyerdahl, the reading passages are about the science of shyness and Guryev
 * porridge, and the Use of English is a piece on beauty in city planning.
 *
 * 100 points, 180 minutes. The listening recording is not shipped yet, so both
 * tasks point at `municipal-2024-9/listening-1`.
 */
const municipal2024Nine: Paper = {
  id: "municipal-2024-9",

  title: "Муниципальный этап ВсОШ",

  year: 2024,

  level: "9 класс",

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
            audioFile: "municipal-2024-9/listening-1",
            instructions: `For items 1–10 listen to a talk about an explorer and decide whether the statements are TRUE or FALSE according to the text you hear. You will hear the text twice.`,
          },
          [
            {
              text: "The speaker outlined his talk.",
              answer: true,
            },
            {
              text: "Thor Heyerdahl graduated from the University of Oslo with a major in Geography.",
              answer: false,
            },
            {
              text: "Thor Heyerdahl went on his first journey to Polynesia in the first half of the 20th century.",
              answer: true,
            },
            {
              text: "With the Kon-Tiki Thor Heyerdahl proved his theory that humans came to Polynesia with the ocean currents.",
              answer: false,
            },
            {
              text: "The Kon-Tiki expedition did not take off and Heyerdahl continued to travel.",
              answer: false,
            },
            {
              text: "Thor Heyerdahl was alone in the Kon-Tiki expedition.",
              answer: false,
            },
            {
              text: "In the late 60s Thor Heyerdahl tried to prove the contact between ancient Egypt and South America.",
              answer: true,
            },
            {
              text: "In 1958, Thor Heyerdahl established the Norwegian Academy of Sciences.",
              answer: false,
            },
            {
              text: "Thor Heyerdahl was awarded Oscar for the best fiction film.",
              answer: false,
            },
            {
              text: "Thor Heyerdahl passed away in his hometown.",
              answer: false,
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
            audioFile: "municipal-2024-9/listening-1",
            instructions: `For items 11–15 listen to a conversation between a student representative and the principal of the college board of governors. Choose the correct answer (A, B or C). You will hear the text only once.`,
          },
          [
            {
              stem: "At the beginning of the conversation, the principal announced the issue of parties in",
              options: [
                "students' dorms.",
                "college libraries.",
                "music halls.",
              ],
              answer: 0,
            },
            {
              stem: "What is NOT TRUE about the parties?",
              options: [
                "They are not lengthy.",
                "They hinder studying process.",
                "They annoy many students.",
              ],
              answer: 0,
            },
            {
              stem: "The principal's first idea was to",
              options: [
                "forbid the parties in the halls of college dorms.",
                "change the time for the parties.",
                "allow parties for a small fee.",
              ],
              answer: 1,
            },
            {
              stem: "What does the principal think about Eva's idea of one party a semester?",
              options: [
                "She finds it fair to everyone.",
                "She doesn't find it viable.",
                "She doesn't think it will be very popular among students.",
              ],
              answer: 1,
            },
            {
              stem: "What is NOT the final solution to the problem?",
              options: [
                "Students will have to pay for the room.",
                "Students will have to arrange their parties in a different building.",
                "Students will have to reduce the number of parties per semester.",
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
            context: `# Learning about the science of shyness
## David Robson talks about his own experience of getting to grips with shyness

On the day I received an offer from my first-choice university, I expected to feel elation and excitement. I had spent years preparing for this moment, and yet when it came, I felt only dread at the thought of freshers' week and all the social challenges this would inevitably involve. Nonetheless, I assumed this was a stroke of extreme good luck – a one-off, though the potential for rejection seemed immense, and I feared I would spend the next few years in loneliness. But, luckily, I was wrong.

Today, as a science writer, I've witnessed a wealth of new research that has identified the psychological barriers that prevent us from building better relationships. Consider a phenomenon known as the liking gap. In a series of experiments, psychologists asked two strangers to meet and chat and then questioned each party about their expectations and perceptions of the conversation. Before speaking, both assumed that the exchange would feel uncomfortable – yet they ended up enjoying it far more than they had believed they would.

One study examined the impressions of university dorm-mates, with questionnaires in September – when they first met – and follow-ups in October, December, February and May. The researchers found the liking gap, firmly established on the first meeting, persisted for several months, until the roomies had eventually formed a more stable relationship with more accurate judgements of each other's feelings.

When I first learned about this research, I couldn't help but cringe at all the times I had been afflicted by the liking gap at university. After meeting charming, funny and kind people, whom I wanted to get to know better, I would doubt that this was reciprocated. As a result, I would avoid any further contact for fear that I might seem embarrassingly needy. I would even turn down party invitations from people who I genuinely appreciated and admired, on the assumption they had only asked me out of politeness.

I believe, the liking gap has its roots in too much introspection. We are so busy worrying about the impression we've given – and agonising over every tiny thing that we might have said wrong, thought wrong, done wrong – that we miss all the positive signals. We don't notice someone's laughter or encouraging smile or the warmth in their eyes.

Digging into the scientific literature, I soon found examples of many other misplaced fears. For instance, many of us are too shy about giving compliments or expressing our gratitude for other's actions, for instance. We assume that they already know how great they are and we doubt our abilities to express those compliments elegantly. We imagine our gestures will seem clumsy and awkward.

Expressing appreciation of others not only brings joy to the person receiving the praise but also to the person saying it; most people feel much better for having spoken their warm feelings. Unfortunately, our natural reserve means that most of us miss out on these opportunities to cement our bonds.

Surprisingly, I have found that simply learning about concepts such as the liking gap can help us conquer our shyness, but it also needs perseverance if the effects are to last. As you will have found when learning any skill, greater confidence comes with regular practice outside our usual comfort zones.

For me, an ambition to speak Italian gave me the necessary push. As my fluency in the language increased, I started arranging “conversation exchanges” with native speakers who wished to practise their English. Needless to say, I made many blunders, but I was touched to see how sensitively my conversation partners saved me from embarrassment and how easy it was to build a friendship despite the language barrier. Striking up new conversations in my native language suddenly felt a lot less daunting.

At the height of my shyness at university, it would have seemed inconceivable that I would write a book about social connection – let alone support it with public talks and media interviews. I don't regret those years of anxiety, I remember that time with overwhelming gratitude to all the people who proved my fears of rejection to be false.`,
          },
          [
            {
              stem: "When David was accepted to the chosen university, he",
              options: [
                "decided to turn the invitation down immediately.",
                "felt thrilled and overjoyed about the news.",
                "was eager to welcome new challenges in life.",
                "reacted differently to what he had anticipated.",
              ],
              answer: 3,
            },
            {
              stem: "The liking gap experiment shows that people",
              options: [
                "underestimate how much others can like their company.",
                "feel uncomfortable about asking questions.",
                "are initially embarrassed about answering questions.",
                "are prepared for criticism and judgement.",
              ],
              answer: 0,
            },
            {
              stem: "According to the research conducted at university, the liking gap",
              options: [
                "wears off within a couple of hours.",
                "remains unbridgeable for some people.",
                "lingers for quite a long time.",
                "helps build a more stable relationship.",
              ],
              answer: 2,
            },
            {
              stem: "David didn't pursue further contact with the people he liked because",
              options: [
                "asking someone out made him cringe.",
                "he doubted their genuine interest in him.",
                "he was embarrassed to get too much attention.",
                "he felt uncomfortably inferior to them.",
              ],
              answer: 1,
            },
            {
              stem: "David thinks that the liking gap arises from",
              options: [
                "focusing on one's own thoughts and behaviour.",
                "missing out on the funny side of everyday life.",
                "a wish to make a good first impression.",
                "lack of encouragement from others to start a conversation.",
              ],
              answer: 0,
            },
            {
              stem: "People avoid paying compliments because they",
              options: [
                "don't want to be interfering and nosy.",
                "are not being complimented in return.",
                "believe it is simple flattery.",
                "think they may sound impolite and inept.",
              ],
              answer: 3,
            },
            {
              stem: "According to David, showing appreciation results in",
              options: [
                "creating a warm atmosphere.",
                "cementing friendly feelings.",
                "being praised in return.",
                "shared feelings of comfort and pleasure.",
              ],
              answer: 3,
            },
            {
              stem: "When fighting shyness it is important",
              options: [
                "to stay determined.",
                "to remain in you comfort zone.",
                "to practise longer every day.",
                "to work at the liking gap issue.",
              ],
              answer: 0,
            },
            {
              stem: "What is NOT true about David's “conversational exchanges”?",
              options: [
                "He felt embarrassed because of the language barrier.",
                "It became easier for him to initiate a talk in English.",
                "His partners were delicate and understanding.",
                "He made mistakes when speaking Italian.",
              ],
              answer: 0,
            },
            {
              stem: "Looking back, now David feels:",
              options: [
                "rejected and anxious.",
                "surprised and thankful.",
                "supported and appreciated.",
                "regretful and nostalgic.",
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
            context: `# Guryev porridge

One of the staples of the Russian cuisine and daily diet historically has always been porridge. (1) ____. Guryev porridge' breaks all the rules. (2) ____. You can serve it every day or on a festive table.

(3) ____. However, in this case, there is abundant evidence that Count and Minister of Finance Dmitry Guryev did indeed bring this amazing dish into the everyday life of Russian nobility.

(4) ____. The Count in fact was difficult to surprise with culinary masterpieces, but this dish made an indelible impression on him. Soon after Guryev's porridge began to conquer the estates and country mansions of Russian nobility. (5) ____. The dish was very popular and became a favorite dessert of Emperor Alexander III.

In Russian cuisine, Guryev porridge appeared at about the same times as beef Stroganoff. (6) ____. The main reason is the extremely laborious method in which it has to be cooked. (7) ____.

Semolina porridge itself proves to be a deceptively simple but simultaneously complicated porridge, a feature that differentiates it from all other traditional Russian porridges. (8) ____. However, many still love it: it takes just a few minutes to cook and has a very tender and creamy consistency.

(9) ____. Even though it sounds not particularly tasty, these skins are sweet and delicious, giving the porridge its signature caramelly taste that distinguishes it from other desserts.

To “assemble” the dish you have to first cover the bottom of the bowl with a layer of porridge. (10) ____. Repeat the layering, ending with porridge on top.

# Sentences:

A) The method involves layering semolina cooked with whole milk or cream with golden skins from baked cream.

B) Guryev porridge is said to have been created in the XIX century by Zakhar Kuzmin – a serf cook of Dmitry Guryev.

C) Then top it with a layer of baked milk skins, then a light layer of caramelized nuts, broken into pieces, then the mixed fruit.

D) The dish is a unique combination of semolina, nuts, berries and caramel-flavored milk skins which turn a simple porridge into a scrumptious sweet dish.

E) The problem is that semolina can form into lumps during cooking, and kids and adults usually can't stand this.

F) The name Guryevskaya was firmly entrenched for the porridge, although its biggest fan did not even know the recipe for its preparation.

G) Regardless of the theories, it is unquestionable that the dish has a century-long history, as it was even served during the coronation of Tsar Alexander III in 1881.

H) Moreover, we tend to associate porridge with a healthy breakfast routine, and not with a show-stopping dessert.

I) However, unlike the latter, the classical interpretation of the former is not easy to find in modern restaurants.

J) Another signature ingredient in Guryev porridge is baked milk “skins”.

K) Over the centuries recipes have been attributed to historical figures without any basis.`,
          },
          ["H", "D", "K", "B", "F", "I", "A", "E", "J", "C"].map(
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
            context: "# Why doesn't Britain care about beauty?",
            instructions: `Some lines are correct (put "V"), some have a word which should NOT be there (write the word).
If a line is correct, put a tick. Use letter "V" as a tick. If a line has a word which should not be there, write the word in a given space. There are two examples at the beginning (0 and 00). You must write the word as it is given.`,
          },
          [
            {
              text: "A Japanese developer has been announced it will demolish a new tower of luxury flats in Tokyo only weeks from completing. The reason? The 10-storey building was blocking beautiful views of Mount Fuji.",
              answer: "been",
            },
            {
              text: "The idea a developer would reach such a decision in Britain is inconceivable. In London, flats are usually built to make a profit. If they have a beautiful view, good luck to those who buying them. To hell with anyone else's beauty.",
              answer: "who",
            },
            {
              text: "One of what was the government's last decision greenlighting a huge 20-storey concrete slab that is being about to rise on the banks of the Thames next to the National Theatre.",
              answer: "being",
            },
            {
              text: "It is hideous, and will dominate the once-glorious view of the St Paul's cathedral from Waterloo Bridge. Paradoxically, its developer is a Japanese Corporation Mitsubishi.",
              answer: "the",
            },
            {
              text: "Beauty is a word you never hear in British election campaigns. They are about money and little else. In Tokyo, the dignified regulation of the public sector does matters.",
              answer: "does",
            },
            {
              text: "Maintaining the beauty of the environment is not a nimby fad but a duty expected of government in the public's interest and pleasure.",
              answer: "V",
            },
            {
              text: "The current collapse of planning control in the capital has seen two Nine Elms towers to rise almost 60 storeys, making Big Ben look like a toothpick in comparison. Last week, another “luxury” monster was announced up-river, near Battersea Park.",
              answer: "to",
            },
            {
              text: "The company behind the scheme is spotted a subsidiary of Cerberus Capital Management, run by an American billionaire, Stephen Feinberg.",
              answer: "spotted",
            },
            {
              text: "These towers now are litter the Thames, being mostly foreign-owned and empty. A Guardian survey of one Vauxhall tower revealed just 10% of its occupants are British.",
              answer: "are",
            },
            {
              text: "The new Battersea tower could hardly be more out of place. It will soar as a ghostly presence over the visually delicate neighbourhood of Chelsea. It will also tower over the secluded acres of the park and continue the conversion of the Thames into an utterly urban canyon.",
              answer: "utterly",
            },
            {
              text: "I cannot imagine another world city that would permit such visual outrages. Parisians laugh with derision at what has been done to London's skyline. Romans are astonished. Americans ask, but who is in charge?",
              answer: "V",
            },
            {
              text: "No one consults London's citizens in any meaningful way on these planning decisions. They are visible assertions of the power of a greed.",
              answer: "a",
            },
            {
              text: "High-buildings policy in the capital is supposedly overseen by the mayor, at present Sadiq Khan. Like his predecessors, Ken Livingstone and Boris Johnson, he has no sense of beauty. Government ministers also hardly refuse to interfere because their party coffers are stuffed by the building lobby.",
              answer: "hardly",
            },
            {
              text: "In Tokyo, we see democracy working. The Fuji affair is that of a community demanding that the beauty of its surroundings shall be respected by elected authority.",
              answer: "shall",
            },
            {
              text: "The sadness is that no British politician has the guts to tell Mitsubishi to show London the deference to beauty demanded in Japan.",
              answer: "V",
            },
          ],
          [
            {
              text: "A Tokyo developer will demolish down a building for spoiling the view. Why doesn't Britain care about beauty?",
              answer: "down",
            },
            {
              text: "Politicians and planners are allowing the Thames to become an urban canyon –avarice always seems to win out.",
              answer: "V",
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
              original: "Richard says he prefers to do his homework on his own.",
              cue: "rather",
              target:
                "Richard says that ______ ______ ______ ______ do his homework with other people.",
              words: 4,
              answer: "he would rather not",
            },
            {
              original: "They will ask a professional chef to do all the cooking.",
              cue: "have",
              target:
                "They will ______ ______ ______ ______ ______ by a professional chef.",
              words: 5,
              answer: "have all the cooking done",
            },
            {
              original: "Scientists claim that they have found a cure for cancer!",
              cue: "to",
              target: "Scientists claim ______ ______ ______ a cure for cancer!",
              words: 3,
              answer: "to have found",
            },
            {
              original: "Pam said she had never seen the missing ticket.",
              cue: "having",
              target: "Pam ______ ______ ______ the missing ticket.",
              words: 3,
              answer: "denied having seen",
            },
            {
              original: "It took Colin five minutes to find his car keys.",
              cue: "searching",
              target: "Colin ______ ______ ______ ______ ______ his car keys.",
              words: 5,
              answer: "spent five minutes searching for",
            },
            {
              original:
                "A short meeting of the cast will take place after today's rehearsal.",
              cue: "by",
              target:
                "Today's rehearsal ______ ______ ______ ______ a short meeting of the cast.",
              words: 4,
              answer: "will be followed by",
            },
            {
              original:
                "I'll be happy to show you round the sights of my city when you come to visit me.",
              cue: "take",
              target:
                "It'll be a ______ ______ ______ ______ ______ a sightseeing tour of my city when you come to visit me.",
              words: 5,
              answer: "pleasure to take you on",
              accept: ["pleasure to take you for"],
            },
            {
              original:
                "The artist painted fabulous pictures of the rainforest although he had never travelled outside his hometown.",
              cue: "spite",
              target:
                "The artist painted fabulous pictures of the rainforest ______ ______ ______ ______ ______ travelled outside his hometown.",
              words: 5,
              answer: "in spite of never having",
              accept: ["in spite of having never"],
            },
            {
              original: "If you ask me, feng shui doesn't work.",
              cue: "far",
              target:
                "______ ______ ______ ______ ______ concerned, feng shui doesn't work.",
              words: 5,
              answer: "As far as I am",
            },
            {
              original:
                "You have to be very patient to work as a primary school teacher these days.",
              cue: "deal",
              target:
                "Working as a primary school teacher calls ______ ______ ______ ______ ______ patience these days.",
              words: 5,
              answer: "for a great deal of",
              accept: ["for a good deal of"],
            },
          ]
        ),

        /* Task 3 — word formation */
        ...wordFormation(
          {
            prefix: "3",
            task: "uoe-3",
            title: "Task 3",
            context: `# The creativity crisis in English schools

Schools in England face a “creativity crisis” with the number of creative arts students and teachers down by as much as 20 per cent in some subjects after a decade of (1) ______.

Pupils' (2) ______ in the creative arts is considered by many to be a key factor in their recovery from the pandemic yet specific government funding for music, arts and cultural programmes will equate to just £9.40 per pupil this year.

The new analysis of government data shows that the number of GCSE music and drama students has fallen by a (3) ______ over the last decade, a trend mirrored by a drop in the number of drama teachers.

School reforms have caused pupils to move away from arts subjects such as dance, music and art, and towards more traditional (4) ______ subjects such as geography and English.

In (5) ______ education, there was an outcry in May from artists and musicians who accused the government of neglecting the country's “cultural national health” after becoming aware of plans for a 50% funding cut to arts subjects at universities, which could come into effect from this autumn.

The shadow schools minister, Peter Kyle, said the government's refusal to back school arts threatened children's recovery from the pandemic and the country's future (6) ______.

He said creative industries contribute £11bn to the UK economy, but warned that this would be under threat if fewer pupils had the chance to learn such skills. “After a decade of failure on school arts, the Conservatives are out of step with parents' (7) ______.”

The study of music is an area of particular concern, with critics warning that it is (8) ______ becoming the preserve of wealthier families.

Music provision for children in key stage 3 (ages 11-14) has been reduced, the report finds, and primary-level (9) ______ teachers are offered shrinking amounts of musical training.

Responding to a parliamentary question from Labour, the school standards minister, Catherine McKinnell, said the government values the arts and supports the creative arts (10) ______ the education system.`,
            instructions: `Use the word given in capitals at the end of each line to form a new word that fits in the space in the same line. There is an example at the beginning (0).`,
            example: {
              sentence:
                "‘(0) ______ crisis’ looms for English schools due to arts cuts. The number of GCSE music and drama students fell over last decade, research finds.",
              cue: "CREATE",
              answer: "creativity",
            },
          },
          [
            { cue: "INVEST", answer: "underinvestment" },
            { cue: "ENGAGE", answer: "engagement" },
            { cue: "FIVE", answer: "fifth" },
            { cue: "ACADEMY", answer: "academic" },
            { cue: "FAR", answer: "further" },
            { cue: "PROSPER", answer: "prosperity" },
            { cue: "PRIORITISE", answer: "priorities" },
            { cue: "INCREASE", answer: "increasingly" },
            { cue: "TRAIN", answer: "trainee" },
            { cue: "THROUGH", answer: "throughout" },
          ]
        ),

        /* Task 4 — matching */
        ...matching(
          {
            prefix: "4",
            task: "uoe-4",
            title: "Task 4",
            instructions: `Match items 1–10 to the phenomena A–N. There are some extra phenomena which do not match.`,
            context: `A) John Keats' poetical credo

B) a true friend who stays with you through thick and thin

C) Robert Burns' famous poem

D) the situation in which too much attention is given to buying and owning things

E) he was chosen to design the Clifton Suspension Bridge. From this Bristol connection came the chance to create the Great Western Railway which came into Windsor in 1849. His legacy can be seen in his railways, bridges and steamships he contributed to a golden age in Britain's history.

F) Oklahoma is nicknamed so because of the settlers who moved into the Unassigned Lands before the designated commencement of the Land Rush of 1889.

G) he was one of the most important engineers and scientists in history. His work on the modern steam engine kick-started the entire Industrial Revolution at home in Great Britain and in the rest of the world.

H) The Progressive Party (a.k.a. the Bull Moose Party) adopted the idea when it chose Roosevelt as its candidate in the 1912 presidential election. It appeals to the near-universal desire for fairness.

I) an annual summer event that takes place in August in Ireland where there are many performances of plays and music, and other forms of entertainment

J) an American inventor and computer engineer who was part of the team that developed some of the key components to early computers in the 1980s.

K) a Welsh summer event dedicated to music, literature and performing arts. It runs over the first week in August. It is held in a new venue every year, occasionally the event has been held in England. It features about 6,000 competitors who compete in a number of categories, including Folk Songs, Brass Bands, String Music, Choral Section, Vocal Section, and others.

L) an English mathematician who has been called the first computer programmer for writing an algorithm, or a set of operating instructions, for the early computing machine built by Charles Babbage in 1821.

M) someone who is a good friend when it is easy to be one and who stops being one when you are having problems

N) Oklahoma is nicknamed so because people here habitually show up for dinner before the invitation is even sent.`,
          },
          [
            { label: "The Sooner State", answer: "F" },
            { label: "A Square Deal", answer: "H" },
            { label: "Ada Lovelace", answer: "L" },
            { label: "The Eisteddfod", answer: "K" },
            { label: "fair-weather friend", answer: "M" },
            { label: "Isambard Kingdom Brunel", answer: "E" },
            { label: "consumerism", answer: "D" },
            {
              label:
                "A thing of beauty is a joy for ever: Its loveliness increases; it will never Pass into nothingness…",
              answer: "A",
            },
            { label: "James Watt", answer: "G" },
            {
              label:
                "Wherever I wander, wherever I rove, The hills of the Highlands for ever I love.",
              answer: "C",
            },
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

*Jim got off the train and realized he was holding the wrong bag.*

The story must have a title and must include:

• a phone call
• a new friend

Write 200–250 words (the title is included in the word count).`
        ),
      ],
    },
  ],
};

export default municipal2024Nine;
