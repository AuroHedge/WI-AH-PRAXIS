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
 * Муниципальный этап ВсОШ 2026–2027, 9 класс.
 *
 * The source prints the second listening task as "Задание 2–6" and its reading
 * passage task as "Задание 7–16"; both are renumbered from 1 here, the way the
 * rest of the library numbers a task, so the totals still add up to 100
 * (15 + 20 + 45 + 20).
 */
const municipal2026Nine: Paper = {
  id: "municipal-2026-9",

  title: "Муниципальный этап ВсОШ",

  year: 2026,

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
            audioFile: "municipal-2026-9/listening-1",
            instructions: `For items 1-10 listen to a talk by Jack Marlow, a volunteer, and decide whether the statements are TRUE (A) or FALSE (B) according to the text you hear. You will hear the text twice.`,
          },
          [
            {
              text: "Jack Marlow found out about Project Shark by reading a magazine article.",
              answer: true,
            },
            {
              text: "Jack’s father taught him to dive when he was fifteen, so he didn't need the pool lessons.",
              answer: true,
            },
            {
              text: "The flight to Fiji took 35 hours, and Jack was so tired that he slept through the entire bus ride from the airport and saw nothing.",
              answer: false,
            },
            {
              text: "During dives, experts always join the volunteers to ensure safety.",
              answer: true,
            },
            {
              text: "Bull Sharks are described as fast hunters, just as Jack had imagined.",
              answer: false,
            },
            {
              text: "Bull Sharks prefer deep ocean waters, so volunteers often dive to depths of 30 metres.",
              answer: false,
            },
            {
              text: "Jack’s previous personal depth record was 22 metres, which he managed to beat during the programme.",
              answer: true,
            },
            {
              text: "Jack was mainly responsible for studying the behaviour of sharks.",
              answer: false,
            },
            {
              text: "Jack saw Tiger Sharks, Hammerhead Sharks, Zebra Sharks and Great White Sharks during his time in Fiji.",
              answer: false,
            },
            {
              text: "An Australian volunteer gave Jack surfing lessons, and they continued to keep in touch for some time after Jack returned.",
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
            // One recording covers the whole segment, as in every other paper.
            audioFile: "municipal-2026-9/listening-1",
            instructions: `For items 11-15 listen to a conversation. Choose the correct answer (A, B or C). You will hear the text only once.`,
          },
          [
            {
              stem: "At the beginning of the conversation, Susan feels that",
              options: [
                "the week has passed quickly.",
                "the week has been very long.",
                "Friday has come too soon.",
              ],
              answer: 1,
            },
            {
              stem: "What does Susan have to do on Saturday?",
              options: [
                "Go out for dinner with her parents.",
                "Cook and clean her place.",
                "Go to a party on a boat.",
              ],
              answer: 1,
            },
            {
              stem: "What is NOT TRUE about Michael's plans for Friday night?",
              options: [
                "He was planning to go out with former colleagues.",
                "He is looking forward to going out.",
                "He feels too tired to go out.",
              ],
              answer: 1,
            },
            {
              stem: "What is Michael going to do on Saturday night?",
              options: [
                "Stay at home and rest.",
                "Have dinner at a French restaurant.",
                "Attend a party on a boat.",
              ],
              answer: 2,
            },
            {
              stem: "What does Michael plan to do on Sunday?",
              options: [
                "Take care of some work-related tasks",
                "Go out for dinner with some friends",
                "Call Susan to tell her about the weekend",
              ],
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
            instructions: `For items 1–10, read the passage below and choose option A, B, C or D which best fits according to the text.`,
            context: `# From sceptic to superfan: how trying unlikely hobbies changed my life
## Amy Wild, a freelance writer, describes how forcing herself to try activities she once dismissed as “not her thing” helped her escape routine, build friendships and rediscover curiosity.

For most of my adult life, I treated personal taste as something fixed and permanent. There were things I liked and things I definitely did not like, and I rarely questioned these categories. Salsa dancing? Absolutely not. Book clubs? Worse. Contemporary theatre involving audience participation? My idea of hell. I had quietly built a version of myself around certainty – certainty about what I enjoyed, who I was and what kinds of people I belonged with.

When I moved to London, that certainty hardened into routine. My days became consumed by work, commuting and the endless cycle of emails, meetings and tired evenings scrolling through my phone. Without really noticing it, I had stopped trying anything unfamiliar. My social life narrowed, my curiosity faded and, although nothing was technically wrong, life began to feel repetitive in a way I struggled to explain.

The turning point came through my housemates, who seemed determined to drag me into experiences I instinctively resisted. They attended strange theatre performances, dance classes and late-night jazz events with a level of enthusiasm I found baffling. My automatic response was always refusal. I simply assumed these activities were “not me”.

Eventually, however, I began to wonder whether that attitude was trapping me inside a smaller life than I wanted. I had read somewhere that children often need repeated exposure to unfamiliar foods before they learn to enjoy them. Perhaps adults approached experiences in much the same way. Maybe disliking something immediately did not necessarily mean it was incompatible with my personality.

So I started experimenting. The first challenge was a book club, despite the fact that reading had always felt exhausting to me because of dyslexia. I expected awkward silences and intellectual competition. Instead, I found warm conversations, humour and a surprising sense of relief in discussing ideas with people who were equally uncertain and imperfect.

Encouraged by this experience, I continued saying yes to invitations I would previously have rejected automatically. Soon I found myself attending spoken-word nights, jazz performances and line-dancing lessons. Most recently, I tried out my local library’s chess club. I was easily 30 years younger than everyone else, but that didn’t matter. Sitting opposite people with wildly different life stories made me realise how rarely I speak with people from other generations outside work or family. We talked about their past careers, local news, and I learned new chess moves. And honestly, there’s nothing quite like being wiped off the board by someone who’s been playing since before your parents met. It was comforting, if a little humbling, and I felt more of a connection with others there than at any organised twentysomethings social event I’ve attended.

What surprised me most was not the hobbies themselves but the way they began connecting different parts of my life. Conversations at the book club led to theatre recommendations; theatre nights led to gallery visits; gallery visits introduced me to people I would never otherwise have met. Gradually, my world became larger and more interesting simply because I had stopped rejecting experiences before giving them a chance.

Most importantly, I realised that hobbies do not need to become identities or achievements to matter. I did not suddenly transform into an expert dancer, theatre critic or literary intellectual. The value came from participation itself, from allowing myself to remain a beginner without embarrassment.

These days, whenever I feel the instinctive urge to dismiss something unfamiliar, I try to pause before saying no. Usually, I count to five, introduce myself to the friendliest-looking person in the room and wait for the awkwardness to pass. Most of the time, it does. And occasionally, what begins as discomfort turns into something unexpectedly meaningful.`,
          },
          [
            {
              stem: "What does Amy suggest about her attitude before trying new hobbies?",
              options: [
                "She believed interests naturally changed with age.",
                "She avoided activities she considered outside her identity.",
                "She preferred solitary hobbies to social ones.",
                "She regularly experimented with unfamiliar experiences.",
              ],
              answer: 1,
            },
            {
              stem: "How does Amy describe her emotional state after moving to London?",
              options: [
                "She felt frustrated by an inability to achieve ambitious goals.",
                "She became anxious about failing to adapt to a new environment.",
                "She regretted prioritising social relationships over career progress.",
                "She experienced a vague dissatisfaction despite outward stability.",
              ],
              answer: 3,
            },
            {
              stem: "How does Amy portray her housemates in the third paragraph?",
              options: [
                "As individuals whose enthusiasm challenged Amy’s assumptions.",
                "As people attempting to impose their lifestyle on others aggressively.",
                "As highly artistic people disconnected from ordinary social life.",
                "As friends who underestimated Amy’s discomfort in groups.",
              ],
              answer: 0,
            },
            {
              stem: "What realisation caused Amy to reconsider her previous outlook?",
              options: [
                "Personal preferences may be shaped through familiarity.",
                "Taste and preference are determined more by biology than by experience.",
                "Emotional maturity means abandoning unrealistic expectations.",
                "Most individuals return to interests they enjoyed earlier in life.",
              ],
              answer: 0,
            },
            {
              stem: "What did Amy discover during her first book club meeting?",
              options: [
                "Participants were strongly focused on intellectual debate.",
                "Her difficulties with reading made participation impossible.",
                "The atmosphere was more welcoming than expected.",
                "Most people there already knew one another well.",
              ],
              answer: 2,
            },
            {
              stem: "What did Amy find particularly valuable about attending the board-game meetings?",
              options: [
                "They provided an opportunity to compete with highly skilled opponents.",
                "They exposed her to perspectives rarely faced in everyday life.",
                "They helped her reconnect with elderly members of her family.",
                "They created a more intellectually demanding atmosphere.",
              ],
              answer: 1,
            },
            {
              stem: "How does Amy ultimately view the experience of losing to older participants?",
              options: [
                "As evidence that natural ability matters more than practice.",
                "As a discouraging reminder of their lack of experience.",
                "As an unexpectedly reassuring and meaningful interaction.",
                "As proof that she still needs to learn to accept defeat calmly.",
              ],
              answer: 2,
            },
            {
              stem: "What does the text suggest about the relationship between Amy’s hobbies?",
              options: [
                "They gradually introduced her to wider social and cultural experiences.",
                "They distracted her from developing deeper friendships.",
                "They encouraged her to become more academically ambitious.",
                "They replaced her previous interest in professional success.",
              ],
              answer: 0,
            },
            {
              stem: "What conclusion does Amy reach about personal interests?",
              options: [
                "Their significance depends largely on measurable improvement.",
                "They become worthwhile only when integrated into one’s identity.",
                "They are most rewarding when pursued alongside equally ambitious people.",
                "Their importance lies in engagement rather than mastery.",
              ],
              answer: 3,
            },
            {
              stem: "What strategy does Amy now use when faced with unfamiliar situations?",
              options: [
                "She relies on careful preparation to reduce uncertainty.",
                "She deliberately postpones judgement long enough to adapt socially.",
                "She avoids environments that produce emotional discomfort.",
                "She focuses on finding people with similar backgrounds and interests.",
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
            instructions: `For items 1–10, read the passage below and choose which of the sentences A–K fit into the numbered gaps in the text. There is one extra sentence which does not fit in any of the gaps.`,
            context: `# Midnight Runners: More than just a run

Picture the scene: it is 9:30 on a Wednesday evening, the city streets bathed in neon and amber, and most sensible people are winding down. (1) ______. Welcome to Midnight Runners – the free, after hours running collective that has quietly conquered the world's metropolitan nightscapes.

(2) ______. Nobody who laced up that time could have imagined just how far – or how fast – the idea would spread. (3) ______.

Unlike traditional running clubs obsessed with pace and personal records, this one prioritises connection and collective energy. Music blares from a central speaker carried by the run leader, and the unspoken rule is simple: nobody gets left behind. (4) ______.

The practicalities of joining are deliberately kept frictionless. (5) ______. There is no subscription fee and no other hidden costs, no prior experience is needed, and there’s no obligation to return. (6) ______.

This inclusive philosophy makes Midnight Runners particularly appealing to those who find conventional gyms intimidating. For newcomers to a city, the club often becomes an instant social network. (7) ______.

Behind every successful event are the volunteer crew captains who design routes and coordinate safety. (8) ______.

Photography and music play a big part, both in enhancing the experience in the moment and in creating images and video that people want to share afterwards. (9) ______. This and word of mouth rather than advertising has fuelled the expansion of Midnight Runners.

The community’s signature event is the Bootcamp Run, a 5-10 km journey broken into short running intervals. (10) ______. It is an intense yet accessible workout designed to prioritize shared energy over competition, successfully blending hard training with a festival atmosphere.

# Sentences:

A) Today, Midnight Runners operates in fifteen major cities across five continents, from Buenos Aires to Berlin, San Francisco to Sydney.

B) Participation requires minimal effort as a single registration through an app grants a lifetime pass to any event worldwide.

C) The organisation actively discourages conversation during sessions so runners can focus fully on performance.

D) Yet here you are, outside a busy bar with hundreds of strangers, trainers laced, portable speakers pulsing, ready to take over the dark asphalt.

E) Besides, office workers, international students, and long term residents alike consistently testify that Midnight Runners gave them a social circle when nothing else had.

F) Pictures and footage of people having a good time is clearly a great way to spread the word.

G) Designed to be social rather than competitive, these evening gatherings offer urbanites a compelling reason to disconnect from screens and rediscover their cities after dark.

H) At each halt, the group performs bodyweight exercises, catching their breath and, more importantly, catching up with one another.

I) Many participants first join for fitness but continue attending because of the strong sense of belonging.

J) Research suggests that those who undertake the role experience even greater gains in wellbeing and community connection than those who only run.

K) The concept was born in London in 2015, when a couple of friends decided to go for a late-night run with a small speaker.`,
          },
          ["D", "K", "A", "G", "B", "I", "E", "J", "F", "H"].map(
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
            context: "# Three Men in a Boat: the Irish stew",
            instructions: `Some lines are correct (put "V"), some have a word which should NOT be there (write the word).
If a line is correct, put a tick. Use letter "V" as a tick. If a line has a word which should not be there, write the word in a given space. There are two examples at the beginning (0 and 00). You must write the word as it is given.`,
          },
          [
            {
              text: "It was still early when we having got settled and George said that, as we had plenty of time, it would be a splendid opportunity to try a good, slap-up supper.",
              answer: "having",
            },
            {
              text: "He suggested that, with the vegetables and the remains of the cold beef and general odds and ends, we should be make an Irish stew. It seemed a fascinating idea.",
              answer: "be",
            },
            {
              text: "Harris and I started to peel the potatoes. The job turned out to be the biggest thing of its kind that I had ever been in. We began cheerfully, one might almost say skittishly but our light-heartedness was gone by the time the first potato was not finished.",
              answer: "not",
            },
            {
              text: "By the time we had got all the peel off and all the eyes out, there was no potato left — at least none were worth speaking of. George came and had a look at it — it was about the size of a peanut. He said, \"You must scrape them.\"",
              answer: "were",
            },
            {
              text: "So we did and that was a harder work than peeling. We worked steadily for five-and-twenty minutes, and did four potatoes. Then we struck.",
              answer: "a",
            },
            {
              text: "George said it was absurd to have only four potatoes in an Irish stew, so we washed half a dozen or so more and put them in without peeling. We also put in a cabbage and about half a peck of peas. George stirred it all up,",
              answer: "V",
            },
            {
              text: "and then he said that there seemed to be a lot of room to spare, so we picked out all the odds and ends and the remnants, and added them both to the stew.",
              answer: "both",
            },
            {
              text: "George said that was the advantage of Irish stew: you got rid of such a lot of things. I fished out a couple of eggs that had got cracked, and we put those in. George said they would hardly thicken the gravy.",
              answer: "hardly",
            },
            {
              text: "I remember that towards the end, Montmorency, our dog, who had evinced great interest in the proceedings throughout, strolled away with either an earnest and thoughtful air,",
              answer: "either",
            },
            {
              text: "reappearing, a few minutes afterwards, with a dead water-rat in his mouth, which he evidently wished to present as his contribution to the dinner; whether in a sarcastic spirit, or because with a general desire to assist, I cannot say.",
              answer: "because",
            },
            {
              text: "We had a discussion as to whether the rat should go in or not. Harris said that he thought it would be all right, mixed up with the other things, and that every other little helped; but George stood up for precedent!",
              answer: "other",
            },
            {
              text: "He said he had never heard of water-rats in Irish stew, and he would rather be on the safe side, and not try experiments. Harris said, \"If you will never try a new thing how can you tell what it's like? It's men such as you that hamper the world's progress\".",
              answer: "will",
            },
            {
              text: "It was a great success, that Irish stew. I don't think I ever enjoyed a meal that more. There was something so fresh and piquant about it.",
              answer: "that",
            },
            {
              text: "One's palate gets so tired of the old hackneyed things: here was a dish with a new flavour, with a taste like nothing else on earth. And it was nourishing, too. As George said, there was far good stuff in it.",
              answer: "far",
            },
            {
              text: "The peas and potatoes might have been a bit softer, but we all had good teeth, so that did not matter much; and as for the gravy, it was a poem — a little too rich, perhaps, for a weak stomach, but enough nutritious.",
              answer: "enough",
            },
          ],
          [
            {
              text: "We got out at Sonning, and went for a walk round the village. It is the most fairy-like nook on the whole river. It is more like a stage village than one built of bricks and mortar.",
              answer: "V",
            },
            {
              text: "We roamed about sweet Sonning for an hour or so, and then, it being too late to push on past Reading, we decided to go back to one of the Shiplake islands, and put up over there for the night.",
              answer: "over",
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
            instructions: `Complete the second sentence so that it has a similar meaning to the first sentence, using the word given. Do not change the word given. Use from three to five words. The number of words is specified in the brackets. Do not use short forms. Please mind both grammar and spelling.`,
            example: {
              original: "The pool isn’t deep enough to swim in.",
              cue: "too",
              target: "The pool <is too shallow to> swim in.",
            },
          },
          [
            {
              original:
                "Rosa found it very difficult to persuade her boss to give her a pay rise.",
              cue: "GREAT",
              target:
                "Rosa had ______ ______ ______ ______ her boss to give her a pay rise.",
              words: 4,
              answer: "great difficulty in persuading",
            },
            {
              original: "A huge portion of roast chicken was served after spinach salad.",
              cue: "BY",
              target:
                "The spinach salad ______ ______ ______ a huge portion of roast chicken.",
              words: 3,
              answer: "was followed by",
            },
            {
              original:
                "The man claimed that he had been nowhere near the factory at the time of the break-in.",
              cue: "TO",
              target:
                "The man claimed not ______ ______ ______ ______ near the factory at the time of the break-in.",
              words: 4,
              answer: "to have been anywhere",
            },
            {
              original: "It is essential that this door is kept unlocked.",
              cue: "SHOULD",
              target: "On no ______ ______ ______ ______ ______ locked.",
              words: 5,
              answer: "account should this door be",
              accept: [
                "account should the door be",
                "occasion should this door be",
                "occasion should the door be",
                "condition should this door be",
              ],
            },
            {
              original:
                "It seems unbelievable that this jewellery is almost a hundred years old when it is so well preserved.",
              cue: "HARD",
              target:
                "This jewellery is in such good ______ ______ ______ ______ ______ to believe that it is almost a hundred years old.",
              words: 5,
              answer: "condition that it is hard",
              accept: ["shape that it is hard"],
            },
            {
              original:
                "As far as punctuality is concerned, Fiona really takes after her mother.",
              cue: "WHEN",
              target:
                "______ ______ ______ ______ punctuality, Fiona really takes after her mother.",
              words: 4,
              answer: "When it comes to",
              accept: ["when it is about", "when we talk about", "when talking about"],
            },
            {
              original:
                "The meeting would have finished earlier if there hadn’t been these interruptions.",
              cue: "FOR",
              target:
                "The meeting would have finished earlier ______ ______ ______ interruptions.",
              words: 3,
              answer: "but for these",
              accept: ["but for the"],
            },
            {
              original:
                "You have to be very patient to work as a primary school teacher these days.",
              cue: "PLENTY",
              target:
                "Working as a primary school teacher calls ______ ______ ______ ______ these days.",
              words: 4,
              answer: "for plenty of patience",
            },
            {
              original: "He quickly became well known in the Parisian art world.",
              cue: "NAME",
              target: "He quickly ______ ______ ______ in the Parisian art world.",
              words: 3,
              answer: "made his name",
            },
            {
              original:
                "It was only when he read Julie’s letter that he understood exactly what was wrong.",
              cue: "UNTIL",
              target:
                "He didn’t understand exactly what was wrong ______ ______ ______ Julie’s letter.",
              words: 3,
              answer: "until he read",
            },
          ]
        ),

        /* Task 3 — word formation */
        ...wordFormation(
          {
            prefix: "3",
            task: "uoe-3",
            title: "Task 3",
            context: `# Playing favourites

My siblings and I always knew when our middle brother was coming to visit my parents: my mother would put out little bowls of prawn cocktail as a special starter. The official (0) ______ was that he didn't come over for Sunday lunch as often as the rest of us.

In truth, despite the prawn cocktail, I did not think my parents had any favourites. Of course, my brothers, sister and I all had different roles in the family. As the (1) ______, for example, I was always the one to go fetch things for my parents.

Research suggests that parental (2) ______ is surprisingly common – and rather than being a quirk of family life, can be very harmful. It occurs in around 65% of families, and has been identified and studied across many different cultures.

It is considered such an important factor in a range of emotional problems that psychologists have a name for it: "parental (3) ______ treatment" (PDT).

For the person who feels like they are treated as (4) ______, the consequences can be profound. Research suggests that from an early age, children are aware of this specific treatment.

It has been associated with low (5) ______ in children, as well as childhood anxiety, depression, and behavioural problems.

The mental health impact may persist into (6) ______, the bias itself may also continue in later life, with parents still playing favourites with their adult children.

And while the parents rather than the siblings bear the responsibility for this, this treatment can harm the sibling bond over the life course and increase (7) ______ and conflict between siblings.

As part of the study, the researchers asked mothers and fathers a direct question, "To which of your children do you feel the most emotional closeness?" After a slight (8) ______, a high proportion of mothers (75%) named one of their children.

Birth order played a role in some aspects, but perhaps not as much as is often assumed. (9) ______, my guess that the first-born would naturally be picked as the "golden child" is not backed up by scientific research.

For emotional closeness, last-born children are more likely to be chosen than the middle or first child. But the strongest predictor of emotional closeness was the parents’ (10) ______ of their child's similarity to them.`,
            instructions: `Use the word given in capitals at the end of each line to form a new word that fits in the space in the same line. There is an example at the beginning (0).`,
            example: {
              sentence:
                "The official (0) ______ was that he didn't come over for Sunday lunch as often as the rest of us.",
              cue: "EXPLAIN",
              answer: "explanation",
            },
          },
          [
            { cue: "YOUNG", answer: "youngest" },
            {
              cue: "FAVOURITE",
              answer: "favouritism",
              accept: ["favoritism", "favo(u)ritism"],
            },
            { cue: "DIFFERENT", answer: "differential" },
            {
              cue: "BEST",
              answer: "second-best",
              accept: ["second best"],
            },
            { cue: "ESTEEM", answer: "self-esteem" },
            { cue: "ADULT", answer: "adulthood" },
            {
              cue: "TENSE",
              answer: "tension",
              accept: ["tensions"],
            },
            { cue: "DELIBERATE", answer: "deliberation" },
            { cue: "SPECIFIC", answer: "specifically" },
            { cue: "PERCEIVE", answer: "perception" },
          ]
        ),

        /* Task 4 — matching */
        ...matching(
          {
            prefix: "4",
            task: "uoe-4",
            title: "Task 4",
            instructions: `For items 1–10, match the items 1–10 to the phenomena A–N. There are some extra phenomena which do not match.`,
            context: `# Items:

1. hanky-panky
2. The chickens come home to roost
3. tour de force
4. Come over here and have a butcher’s at this! (rhyming slang)
5. willy-nilly
6. "The Mount Rushmore State"
7. "The Old Dominion"
8. If the cap fits (wear it)
9. She hit him on the loaf with her brolly and stormed off in a huff. (rhyming slang)
10. magna cum laude

# Phenomena:

A) used to tell someone that they should accept a criticism that another person has made

B) used to warn somebody about someone who sells meat in a shop

C) at the second highest level of the special levels of achievement in a person's studies at a US college or university

D) Virginia

E) South Dakota

F) dishonest or immoral behavior

G) at the third highest level of the special levels of achievement in a person's studies at a US college or university

H) your past actions may cause problems at a later date, especially when this is expected or seems deserved

I) dead

J) one’s head

K) have a look at something

L) an achievement or performance that shows great skill and attracts admiration

M) suddenly, without planning or order

N) Tennessee`,
          },
          [
            { label: "hanky-panky", answer: "F" },
            { label: "The chickens come home to roost", answer: "H" },
            { label: "tour de force", answer: "L" },
            { label: "Come over here and have a butcher’s at this!", answer: "K" },
            { label: "willy-nilly", answer: "M" },
            { label: "“The Mount Rushmore State”", answer: "E" },
            { label: "“The Old Dominion”", answer: "D" },
            { label: "If the cap fits (wear it)", answer: "A" },
            {
              label:
                "She hit him on the loaf with her brolly and stormed off in a huff.",
              answer: "J",
            },
            { label: "magna cum laude", answer: "C" },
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

*Lisa had been waiting for this moment for months, so she checked her phone one last time before leaving.*

The story must include:

• a title
• a surprise gift
• a conversation with a stranger

Write 200–250 words (the title is included in the word count).`
        ),
      ],
    },
  ],
};

export default municipal2026Nine;
