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
 * Муниципальный этап ВсОШ 2025–2026, 10–11 классы.
 *
 * The paper shipped as `municipal-2024` before the library held three variants.
 * It now follows the year-and-grade id, and the old key travels in `legacyIds`
 * so saved progress and attempt history written under it still resolve.
 */
const municipal2025: Paper = {
  id: "municipal-2025-10-11",

  legacyIds: ["municipal-2024"],

  title: "Муниципальный этап ВсОШ",

  year: 2025,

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
            audioFile: "municipal-2025-10-11/listening-1",
            instructions: `For items 1-10 listen to a talk by Gina Purvis, a pilot, and decide whether the statements are TRUE (A) or FALSE (B). You will hear the text twice.`,
          },
          [
            {
              text: "Gina has dreamt of being a pilot since her childhood.",
              answer: false,
            },
            {
              text: "Before becoming a pilot Gina worked as a vet for a few years.",
              answer: false,
            },
            {
              text: "For Gina, working as a teacher was an enthusiasm-boosting experience.",
              answer: false,
            },
            {
              text: "Gina has been working for a commercial airline for the last decade.",
              answer: true,
            },
            {
              text: "Gina says that you can't become a captain if you don't have three thousand flying hours.",
              answer: true,
            },
            {
              text: "Before taking off Gina gets information from the airport information desk to know about problems there.",
              answer: false,
            },
            {
              text: "Gina thinks every pilot has to have a degree in maths.",
              answer: false,
            },
            {
              text: "Gina thinks pilots should be taught people management skills.",
              answer: true,
            },
            {
              text: "Passengers are not allowed on board until the pilot fixes a broken ice chiller.",
              answer: false,
            },
            {
              text: "Gina finds it magical to visit wonderful places.",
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
            // One recording covers the whole segment: the track is 9.5 minutes
            // for a 15-minute section, and both tasks are answered from the
            // same audio. There is no second file to point at.
            audioFile: "municipal-2025-10-11/listening-1",
            instructions: `For items 11-15 listen to a conversation. Choose the correct answer (A, B or C). You will hear the text only once.`,
          },
          [
            {
              stem: "Allie thinks San Francisco is",
              options: [
                "as beautiful as London.",
                "better than London.",
                "different from London.",
              ],
              answer: 2,
            },
            {
              stem: "What is NOT TRUE about Allie?",
              options: [
                "She isn't keen on living in San Francisco.",
                "She couldn't leave Europe to live in a different place.",
                "Her family lives in London.",
              ],
              answer: 1,
            },
            {
              stem: "What does Mark say about Alcatraz?",
              options: [
                "It is on the right of the boat.",
                "It was closed for visitors in 1963.",
                "It was a prison before 1963.",
              ],
              answer: 2,
            },
            {
              stem: "Allie finds information about Alcatraz",
              options: ["exciting.", "surprising.", "unexpected."],
              answer: 0,
            },
            {
              stem: "At the end of the conversation Mark feels",
              options: ["cold.", "embarrassed.", "pity."],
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
            instructions: `For items 1–10, read the passage and choose option A, B, C or D.`,
            context: `# Discovering your ancestral roots: a path to truly feel like yourself
## Greta Solomon, a writer, gained a richer sense of self when she discovered her ancestors were gifted storytellers too.

I've always been proud of my identity as a person of Black Caribbean origin. My mother had left Jamaica aged 10 to join her father and stepmother in England. Similarly, my father left the tiny Caribbean island of Nevis as a teenager, to study maths and engineering. They met, married and settled in a suburb of London, where I was born and raised. I knew the stories of my paternal great-grandfather who was born at the tail end of slavery in St Kitts, the twin island to Nevis. He grew up to be a successful entrepreneur in the construction industry and was instrumental in setting up the first trade union in St Kitts. That was all well documented. But I knew nothing of my African ancestry before the transatlantic slave trade until I decided to take a DNA test that enables you to discover the specific ethnicity of your mother's maternal line, up to 2,000 years ago. Three weeks later, I found out that I'm descended from the Fang and Tikar people of Cameroon and Gabon.

So much of popular psychology focuses on the need to individuate and self-actualise. But the need to belong to a race, culture and community is an integral part of our sense of self. So, how is identity formed? "Identity development is an extremely complex process," explains Dr Sarah Gaither. "The factors include where you're living, messages your parents, peers or teachers give you, and encounters and experiences where someone may question you or notice something different about you. Usually, these encounters cause someone to go and learn about whatever that identity or difference may be. They either accept that part of themselves by learning to internalise it, or decide that the identity doesn't match their sense of self."

Since the age of six, I'd known I was a writer, after a teacher praised a story I wrote. My mother had taught me the alphabet before I went to school and I quickly started reading. She helped nurture my love of literature by taking me to the library every week. By the age of 11 I knew I wanted to be a journalist. I was also fascinated by the mechanics of songwriting, and would listen to Madonna songs on repeat, pulling apart the lyrics to understand how to construct my own songs. I've been a working journalist for eight years, but I don't think my Mum has ever read a single article I've written – she's always shown zero interest in this core part of me.

Discovering that the Tikar people of Cameroon were known for their artistry and storytelling made me realise my deep-rooted love of writing was grounded in something bigger than me. According to the *Roots Revealed* blog, many Tikar people were gifted in writing, acting, dancing and music. Despite my mother's lack of interest I could believe there was a set of ancestors who would have embraced my writerly self and encouraged me to share my stories.

Surely, finding and discovering your ancestral roots can bring a new way of thinking about your identities, and past and present belonging. But I was surprised to learn that from the point of view of science there is no such thing as race – it's a social construct. Research carried out by Dr Keon West suggests that generally, people are good at the things they practise, regardless of their ancestry. He writes, "That said, it can be helpful to remember that the world is full of a large variety of diverse people, and that what is considered weird in one culture is perfectly normal in another. British men, according to stereotypes, notoriously hate dancing. A British man who can't resist the call of dance might take comfort in discovering that he is part Cuban, Trinidadian or Russian, as this can remind him that there are places in the world where dancing is a normal, valued trait in men. This would transform him, in his own mind, from an odd Brit, to a dancer from a line of dancers."

After leaving her homeland, my mother never returned to Jamaica. She said the circumstances of her leaving were too sad for her to ever return. Shortly after taking that DNA test, I visited Jamaica for the first time, finally able to piece together some parts of my and my mother's history. Of her life, I have fragments – photos, stories, hearsay – and events forever etched in my consciousness that remain largely unspoken. I think I will be able to put them all together and learn more about her. Knowing her genetic beginning (and mine) gives me something else I can grasp on to.`,
          },
          [
            {
              stem: "What does Greta highlight as missing from her knowledge about the family background?",
              options: [
                "The specific career paths of her great-grandparents.",
                "Information about other relatives living in Europe.",
                "Details about her earlier roots before recorded family history.",
                "The reasons why their parents chose to marry in London.",
              ],
              answer: 2,
            },
            {
              stem: "What does Greta's great-grandfather seem to represent in the story?",
              options: [
                "An example of someone who made a difference.",
                "A symbol of conflict between different cultures.",
                "A person who disconnected from their native region.",
                "A symbol of freedom for his former slave family on Nevis.",
              ],
              answer: 0,
            },
            {
              stem: "According to Dr Gaither, what often leads people to reflect on who they are?",
              options: [
                "Social pressure to discover our ancestral roots and form an idea of self.",
                "Facing situations where others highlight something unusual about them.",
                "Unexpected meetings with people from one's past.",
                "Advice from friends and family stories about one's ancestors.",
              ],
              answer: 1,
            },
            {
              stem: "What does Dr. Gaither suggest about how people form a sense of who they are?",
              options: [
                "It happens naturally without external influence.",
                "It is mostly shaped by media and entertainment.",
                "It depends entirely on family traditions.",
                "It involves both personal reflection and outside input.",
              ],
              answer: 3,
            },
            {
              stem: "What role did Greta's mother play in her early interest in creative expression?",
              options: [
                "She discouraged her from pursuing reading and writing.",
                "She pushed her to focus on journalism as a more serious job.",
                "She supported her early development but didn't engage with her career.",
                "She enrolled her in music classes from a young age.",
              ],
              answer: 2,
            },
            {
              stem: "What realisation did Greta have after learning about her heritage?",
              options: [
                "Her passion may have been shaped by past generations.",
                "Her ancestors left a lot of written heritage.",
                "Her ancestors were talented songwriters and singers.",
                "Her family background has little influence on personal interests.",
              ],
              answer: 0,
            },
            {
              stem: "What does Greta suggest about her relatives from earlier generations?",
              options: [
                "They would have been critical about her writing.",
                "They would have welcomed her songwriting skills.",
                "They might have discouraged her artistic expression.",
                "They would have appreciated her talents and abilities.",
              ],
              answer: 3,
            },
            {
              stem: "What does Greta find unexpected about scientific views on racial categories?",
              options: [
                "That they are based on genetic facts.",
                "That they are shaped mainly by biology.",
                "That they are not grounded in biological evidence.",
                "That they clearly explain inherited behavior.",
              ],
              answer: 2,
            },
            {
              stem: "How might learning about their background change a person's view of themselves, according to Dr. West?",
              options: [
                "They would stop doing things they used to enjoy.",
                "They might feel less isolated in their behavior.",
                "They would prefer to move to another country.",
                "They would be more interested in learning a new skill.",
              ],
              answer: 1,
            },
            {
              stem: "What did Greta hope to gain by traveling to Jamaica?",
              options: [
                "A chance to meet and reconnect with distant relatives.",
                "A deeper connection to her family's background.",
                "A prospect of settling in Jamaica with her family.",
                "An opportunity to study Jamaican traditions.",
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
            context: `# How I learned to love my alarm clock

Sleep is personal, and no single wake up device will suit everyone. Traditional alarms that blast you awake don't always align with your body's natural rhythms. (1) ______. For me, this device has benefited my sleep-wake cycle more than any other product – perhaps excluding my memory foam mattress.

I'd heard of sunrise alarm clocks some time before but little did I suspect they could resolve my waking woes. So, here they are. (2) ______. The light interacts with our circadian rhythms, as the sun does when it rises, so we wake up biologically prepared for the day.

As a person interested in tech, I often review fascinating and useful gadgets, from electric heaters to smart drinking fountains for cats. (3) ______. Sunrise alarm clocks soon proved to fall into this exclusive category.

I've been a faithful user of sunrise alarm clocks for a year now. (4) ______. Instead of doing it abruptly to a jarring beep in a pitch-dark room, a sunrise alarm clock slowly and gradually lights up my space. The effect reminds me of the gentle feeling of waking up at dawn while camping in the middle of summer. (5) ______.

Research backs up my personal experiences with sunrise alarm clocks.

(6) ______. So using a sunrise alarm clock can be an easy but powerful way to regulate your body's circadian rhythm so you feel more rested during the day and more ready for sleep at night. (7) ______. No one doubts that.

Any sunrise clock has individual settings. (8) ______. To wind down at night I do the whole process in reverse. (9) ______. Consistent bedtime and wakeup routines are a great way to help reset your body's sleep cycle and my sunrise clock is a huge part of mine!

After using a sunrise alarm clock for a year, I've noticed I feel more alert in the mornings. (10) ______. It's been a small change that's made a big difference in how I start and end my day.

# Sentences:

A) They say exposure to bright light in the morning can help boost the production of serotonin, a hormone that regulates mood, and suppresses the production of melatonin, the hormone that helps us feel sleepy.

B) I'm currently awakening to the pinkish hues of a "Spring Sunrise" lightscape, but you can choose from a variety of color schemes, as well as different waking-up sounds like chirping birds, flutes, chimes, bells and more.

C) Essentially, they're a combination of alarm clock and light-therapy device that glows with increasing brightness as your wake-up time approaches.

D) Therefore, your day no longer begins with eyes on-screen – and the road from here to doom scrolling is about the length of a thumbprint.

E) And I can tell you from my own experience that they have truly transformed my attitude about mornings and the process of waking up.

F) I'm more energized though I'm still not jumping out of bed with enthusiasm, but I stay awake once the alarm goes off instead of slipping back into sleep.

G) If waking up feels like a struggle every morning, a sunrise alarm clock might be just the thing to ease the transition.

H) A healthy sleep-wake cycle is crucial for quality sleep, and quality sleep is essential for our health.

I) This is what I really appreciate at times of the year when I need or want to wake up long before sunrise.

J) The clock sets off with a slowly dimming light and gentle sounds that tell my body and brain it's time for bed.

K) It's enjoyable – but only a few of the products change my lifestyle in the long run.`,
          },
          ["G", "C", "K", "E", "I", "A", "H", "B", "J", "F"].map(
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
            context: "# The King's Speech",
            instructions: `Some lines are correct (put "V"), some have a word which should NOT be there (write the word).
If a line is correct, put a tick. Use letter "V" as a tick. If a line has a word which should not be there, write the word in a given space. There are two examples at the beginning (0 and 00). You must write the word as it is given.`,
          },
          [
            {
              text: "The social and political background, having acutely observed and carefully woven into the film's fabric, is the Depression at home, the rise of fascism abroad, and the arrival of the mass media as a major force in our lives.",
              answer: "having",
            },
            {
              text: "Central to the dramatic action are four crucial incidents: the death in 1936 of George V, the first monarch to use the radio to address his subjects; the accession to the throne of his eldest son as Edward VIII and his almost immediate abdication in order not to marry American double divorcee Wallis Simpson;",
              answer: "not",
            },
            {
              text: "the crowning of his successor, George VI; and finally, in 1939, the outbreak of a war for which the king and queen became figureheads of immeasurable national significance alongside with their prime minister, Winston Churchill.",
              answer: "with",
            },
            {
              text: "Although the film involves a man overcoming so a serious disability, it is neither triumphalist nor sentimental.",
              answer: "so",
            },
            {
              text: "The themes are courage, responsibility, and the necessity to place duty above personal pleasure or its contentment.",
              answer: "its",
            },
            {
              text: "The film begins with a brief prologue in which both Bertie as Duke of York (Colin Firth) and his contemporary audience endure agonies of embarrassment as he attempts to deliver a speech at Wembley Stadium during the 1924 Empire exhibition.",
              answer: "V",
            },
            {
              text: "Firth's face is a picture of misery in the opening scene, under his top hat, as if being attending his own funeral.",
              answer: "being",
            },
            {
              text: "It is his first public appearance, required to speak through a microphone to vast crowds at the empire exhibition at Wembley Stadium, and by via live radio to the nation.",
              answer: "by",
            },
            {
              text: "His stammer means he can hardly get a word out of, and the nation cringes with embarrassment.",
              answer: "of",
            },
            {
              text: "His formidable father makes clear to him that this is a new media age. It's not just a matter of looking frightfully regal on a horse; the monarch has required to be able to master the radio microphone.",
              answer: "required",
            },
            {
              text: "The rest takes place between 1934 when his wife (Helena Bonham Carter) arranges for him appointment to see Logue, the unorthodox therapist, and shortly after the beginning of the war when he makes a crucial live broadcast to the world from Buckingham Palace.",
              answer: "appointment",
            },
            {
              text: "Across a great social gulf, they become friends, the king gaining confidence and humanity, deeply affected by the first commoner he's befriended.",
              answer: "V",
            },
            {
              text: "Slowly, Bertie opens up to his new friend about his unhappy childhood, and doesn't notice how his speech is getting improving.",
              answer: "getting",
            },
            {
              text: "Not everyone's going to like this film: some may find it excessively royalist. Because George VI's talking cure is gripping.",
              answer: "Because",
            },
            {
              text: "Overall, the film is a major achievement, with Firth presenting us with a great profile in courage. He finds as many different aspects of stammering as the number of ways of photographing sand explored by Freddie Young in *Lawrence of Arabia* or John Seale in *The English Patient*. And as they did so, he deserves an Oscar.",
              answer: "so",
            },
          ],
          [
            {
              text: "\"The King's Speech\" is a richly enjoyable, instantly absorbing true-life drama about the introverted stammerer King George VI and his exuberant Australian speech therapist Lionel Logue.",
              answer: "V",
            },
            {
              text: "These characters are performed with *a* pure theatrical gusto by Colin Firth as the miserably afflicted monarch, Geoffrey Rush as the twinkly eyed speech coach and Helena Bonham Carter as the Queen.",
              answer: "a",
            },
          ]
        ),

        /* Task 2 — sentence transformation */
        ...transformations(
          {
            prefix: "2",
            task: "uoe-2",
            title: "Task 2",
            instructions: `Complete the second sentence so that it has a similar meaning, using the word given. Use from three to five words. Do not use contractions.`,
            example: {
              original: "The pool isn't deep enough to swim in.",
              cue: "too",
              target: "The pool <is too shallow to> swim in.",
            },
          },
          [
            {
              original:
                "There was a strong wind which caused the fire to spread quickly.",
              cue: "so",
              target:
                "The fire ______ ______ ______ ______ ______ quickly but for a strong wind.",
              words: 5,
              answer: "would not have spread so",
            },
            {
              original:
                "After dropping out of Harvard, he later became one of the richest men in the world.",
              cue: "went",
              target:
                "After dropping out of Harvard, he ______ ______ ______ ______ one of the richest men in the world.",
              words: 4,
              answer: "went on to become",
              accept: ["went on to be"],
            },
            {
              original:
                "I have second thoughts about buying this dress; it does not look nice on me.",
              cue: "regret",
              target:
                "I ______ ______ ______ this dress; it does not look nice on me.",
              words: 3,
              answer: "regret having bought",
            },
            {
              original:
                "People say that the company had plenty of problems last year.",
              cue: "said",
              target:
                "The company ______ ______ ______ ______ ______ plenty of problems last year.",
              words: 5,
              answer: "is said to have had",
            },
            {
              original:
                "I'm trying to find someone with experience of looking after children.",
              cue: "used",
              target:
                "I'm trying to find someone ______ ______ ______ ______ ______ after children.",
              words: 5,
              answer: "who is used to looking",
              accept: ["that is used to looking"],
            },
            {
              original:
                "I'm afraid it will never stop snowing, it's infuriating.",
              cue: "wish",
              target: "I ______ ______ ______ ______ snowing.",
              words: 4,
              answer: "wish it would stop",
            },
            {
              original: "His finger was shot off in the war.",
              cue: "had",
              target: "He ______ ______ ______ ______ off in the war.",
              words: 4,
              answer: "had his finger shot",
            },
            {
              original:
                "Don't worry, the pain won't last for very long.",
              cue: "wear",
              target: "Don't worry, the pain ______ ______ ______ after a while.",
              words: 3,
              answer: "will wear off",
            },
            {
              original:
                "The operation made it possible for him to walk again.",
              cue: "able",
              target:
                "Since the operation he ______ ______ ______ ______ ______ again.",
              words: 5,
              answer: "has been able to walk",
              accept: ["has become able to walk"],
            },
            {
              original:
                "I do not think she wants us to eat in her car.",
              cue: "rather",
              target:
                "I think she ______ ______ ______ ______ ______ eat in her car.",
              words: 5,
              answer: "would rather we did not",
              accept: ["would rather not let us"],
            },
          ]
        ),

        /* Task 3 — word formation */
        ...wordFormation(
          {
            prefix: "3",
            task: "uoe-3",
            title: "Task 3",
            context: `# The Relative Beauty of the Violin

One day, the story goes, Albert Einstein was playing string quartets with his friend Fritz Kreisler, the great (1) ______ violinist. Einstein went wrong. "You know, Albert," said Kreisler, "your trouble is that you can't count." It's a tale told in a (2) ______ of permutations. But what's (3) ______ is that Einstein was also, in his spare time, an eager violinist. "If I were not a (4) ______, I would probably be a musician," he was quoted as saying. "I often think in music. I live my daydreams in music. I see my life in terms of music... I get most joy in life out of music." Now there's a chance to explore the link between music and physics as (5) ______ by Einstein. The violinist Jack Liebeck has teamed up with Brian Foster, Professor of Experimental Physics, for *The Music of the Spheres*, a lecture and recital. Einstein used music to clear his mind while it was twisted up with all these tortuous concepts. It would help him to stand back a little from the problem and (6) ______ his thinking. Playing music opens (7) ______ pathways that otherwise might not open. It makes cross-references between different areas of the brain that might not connect so readily without it. The discoverer of the theory of general (8) ______ attempted at unifying physics, to explain apparently disparate elements within the same framework. Beauty was paramount in Einstein's concept of the universe – (9) ______ not least by *the inner unity* he found in the music of Bach and Mozart. We hear so much on the radio and TV of politicians stressing the importance of *the three Rs*, but it might be more (10) ______ if all kids learned to play a musical instrument. It would focus their brains in a much better way.`,
            instructions: `Use the word given in capitals at the end of each line to form a new word that fits in the space in the same line. There is an example at the beginning (0).`,
            example: {
              sentence: "Einstein sensed the secrets of the (0) ______ in music.",
              cue: "UNIVERSAL",
              answer: "universe",
            },
          },
          [
            { cue: "VIENNA", answer: "Viennese" },
            { cue: "VARY", answer: "variety" },
            {
              cue: "DISPUTABLE",
              answer: "indisputable",
              accept: ["undisputed", "undisputable"],
            },
            { cue: "PHYSICS", answer: "physicist" },
            { cue: "EXAMPLE", answer: "exemplified" },
            {
              cue: "CRYSTAL",
              answer: "crystallise",
              accept: ["crystallize"],
            },
            {
              cue: "NEURON",
              answer: "neural",
              accept: ["neuronal", "neuronic"],
            },
            { cue: "RELATIVE", answer: "relativity" },
            { cue: "INSPIRATION", answer: "inspired" },
            { cue: "PRODUCE", answer: "productive" },
          ]
        ),

        /* Task 4 — matching */
        ...matching(
          {
            prefix: "4",
            task: "uoe-4",
            title: "Task 4",
            instructions: `Match items 1–10 to the phenomena A–N. There are extra phenomena.`,
            context: `A) During her visit to the White House Abraham Lincoln reportedly greeted this lady by saying, "So this is the little lady who made this big war."

B) "I beat him with a stick."

C) She led people to the northern free states and Canada via the Underground Railroad. This helped her gain the name "Moses of Her People".

D) "Wall Street" meaning *the entire U.S. economy* or *the stock market*

E) The building we see today was designed by John Nash, one of the most prominent British architects of the late 18th and early 19th centuries. Indo-Saracenic architecture was very popular for public and government buildings in the British Raj. The exotic elements were sometimes used in England as well.

F) This building was once the crowning glory of London's Hyde Park, attracting audiences from far and wide. Built to house the Great Exhibition of 1851, it only stayed in central London for a year, before being dismantled and reconfigured for its new location in Kent, near London, where it remained for nearly 100 years.

G) *economical* instead of *cheap*

H) He is best known for designing 52 churches in London after the Great Fire of London in 1666. His most famous work is St Paul's Cathedral, which was finished in 1710. Other important buildings he designed include the Royal Hospital Chelsea and the Old Royal Naval College in Greenwich.

I) one of the most prominent British architects of the 19th century. Some of his most famous works include Marble Arch, the Royal Mews, and Buckingham Palace.

J) She helped create many of the modern ways we think about nursing today. She became a leader of nurses who cared for injured soldiers during the Crimean War. She became known as "The Lady with the Lamp."

K) It was published by Benjamin Franklin in America from 1732 to 1758. Besides the usual information, it also included witty sayings, proverbs, and advice. These sayings often taught lessons about hard work and saving money.

L) He was the very first person to sign the Declaration of Independence. Because of his famous signature, people in the United States sometimes say his name when they mean "signature."

M) "I beat him in an argument."

N) It was written by Thomas Paine in 1775 and 1776. It encouraged people in the Thirteen Colonies to seek independence from Great Britain. It was published without its author's name. This was right at the start of the American Revolution. It quickly became incredibly popular.`,
          },
          [
            { label: "The Crystal Palace", answer: "F" },
            { label: "Sir Christopher Wren", answer: "H" },
            { label: "John Hancock", answer: "L" },
            { label: "Poor Richard's Almanack", answer: "K" },
            { label: "metaphor", answer: "M" },
            { label: "The Royal Pavilion", answer: "E" },
            { label: "metonymy", answer: "D" },
            { label: "Harriet Beecher Stowe", answer: "A" },
            { label: "Florence Nightingale", answer: "J" },
            { label: "Harriet Tubman", answer: "C" },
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

Write a story for our magazine. The story must end with the sentence:

*Jim happened to see the letter and decided to book a ticket for the first train heading home.*

The story must include:

• a title
• a rich relative
• a beautiful house

Write 200–250 words (the title is included in the word count).`
        ),
      ],
    },
  ],
};

export default municipal2025;
