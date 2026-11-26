# Polls

Author-written surveys, sent to chosen accounts, answered on the dashboard, read
back as aggregates in **Аналитика**. They are the first instrument that asks a
tester a direct question rather than inferring one from behaviour — which is why
a poll question is *authored*, never generated.

- [Why authoring, not inference](#why-authoring-not-inference)
- [Question types](#question-types)
- [Storage](#storage)
- [Validation, and where it lives](#validation-and-where-it-lives)
- [Who a poll reaches](#who-a-poll-reaches)
- [Answering](#answering)
- [Aggregation](#aggregation)
- [API](#api)

## Why authoring, not inference

Behaviour can tell you that a student stopped mid-section. It cannot tell you
why. A poll can, and the difference between "we measured this" and "we asked
this" has to stay visible in the system, or the dashboard starts presenting
feelings as facts.

So a poll is a stored document with a title, an optional intro, a list of typed
questions and an audience. Nothing derives a question from a signal, and nothing
derives a metric from a poll unless a human reads the aggregate.

## Question types

Five, a closed set (`QUESTION_TYPES` in `server/polls.js`). Adding one is a
deliberate act that touches the composer, the student renderer and the
aggregate.

| type      | renders as                | stored answer        | aggregate                       |
| --------- | ------------------------- | -------------------- | ------------------------------- |
| `scale`   | row of buttons, `min…max` | integer              | count per point, mean           |
| `boolean` | two labelled buttons      | `true` / `false`     | yes / no, share                 |
| `text`    | textarea, capped          | trimmed string       | the strings, verbatim           |
| `single`  | one pick from options     | one option string    | count per option                |
| `multi`   | several from options      | array of strings     | count per option                |

The composer defaults a scale to `0…5` (six buttons, zero included — a spike at
zero is a finding and must be expressible). Bounds: 20 questions, 12 options,
500 characters of text.

An empty text answer is a deliberate skip, so `normalizeAnswers` omits it rather
than storing `""`. A question may be left unanswered entirely; the poll is a
request, not a form with a submit gate.

## Storage

Two tables in SQLite (`server/db.js`) and two key prefixes in the Vercel store.

| SQLite                          | Vercel KV                            |
| ------------------------------- | ------------------------------------ |
| `polls(id, data, created_at, closed_at)` | `polls/<id>`                 |
| `poll_answers(poll_id, user_id, data, updated_at)` | `poll-answers/<id>/<usernameKey>` |

The questions live in `data` as JSON. They are read as a whole and never queried
by field, and the shape is validated on the way in — so encoding them in columns
would buy nothing and cost every schema change a migration.

Poll ids are minted by the server, never accepted from a client:
`poll-YYYYMMDD-<6 random>`. The date first makes a plain ordering chronological.

## Validation, and where it lives

`server/polls.js` is pure and dependency-free: `normalizePoll`,
`normalizeQuestion`, `normalizeAnswers`, `pollReaches`, `answeredCount`. Both API
implementations import it. That is the point — SQLite and Vercel cannot drift on
what a legal question or a legal answer is.

`normalizeAnswers` runs on the **server, against the stored poll**, not against
what the client claims. A client could otherwise post a scale value of 99 or a
choice that was never offered, and the aggregate would be built from it. The
rule is simple: an answer must be a legal answer to *this* question.

## Who a poll reaches

`audience: null` means everyone, *including accounts created tomorrow*. An array
means exactly those usernames.

The null-versus-array distinction is deliberate. Expanding "everyone" into 34
keys at creation time would silently exclude the 35th tester, which is the wrong
failure for a survey aimed at the whole cohort. Conversely a poll sent to three
named people must never quietly grow.

`pollReaches` is checked at **read and at write**. An admin can narrow an
audience after creating a poll, and a link that worked yesterday must not still
write today.

## Answering

`src/components/Polls/Polls.tsx`, on the dashboard, below the recommendations.

Answers save on every interaction — there is no submit button that can fail.
That is the only behaviour that survives a tester's actual attention span: a
half-finished poll stays half-finished rather than being lost. The save is a
**merge**, not a replace, so answering questions 1–3 today and 4–5 tomorrow
works.

On a failed save the UI rolls back to the last server-confirmed state, so it
never claims an answer the server rejected. A closed poll renders disabled
controls.

Selection uses the app's existing grammar: tint, never fill. An answer that is
chosen gets the purple accent tint and accent border, exactly like a selected
option in a paper.

## Aggregation

`server/pollResults.js`, pure, shared by both servers.

Two rules:

- **Per question, not per poll.** Each question has its own denominator, because
  a poll can be partially answered. Dividing every question by the number of
  respondents would make a barely-answered question look like a consensus.
- **Text answers are returned, not summarised.** Counting words on 34 replies is
  not analysis, and it invites reading a number that means nothing. The admin
  gets the strings, in time order, with no attribution unless they explicitly
  turn on `показывать имена`.

Every option on a `single`/`multi` question gets a row even when its count is
zero, so "nobody picked Writing" is visible rather than absent.

Admin result bars use OPRI amber (a reporting surface); the student's selected
answers use purple (an action).

## API

| method   | path                          | who     | does                                  |
| -------- | ----------------------------- | ------- | ------------------------------------- |
| `GET`    | `/api/polls`                  | student | open polls reaching me, with progress |
| `GET`    | `/api/polls/:id`              | student | one poll and my own answers           |
| `PUT`    | `/api/polls/:id/answers`      | student | merge answers; 409 when closed        |
| `GET`    | `/api/admin/polls`            | admin   | every poll with a response count      |
| `POST`   | `/api/admin/polls`            | admin   | create                                |
| `PATCH`  | `/api/admin/polls/:id`        | admin   | close or reopen                       |
| `GET`    | `/api/admin/polls/:id`        | admin   | full aggregate (`?reveal=1` for names)|
| `DELETE` | `/api/admin/polls/:id`        | admin   | delete the poll and its answers       |

Closing is not deleting: responses and results stay readable, which is what
makes closing a poll by mistake safe.

The role check is on the server, not in the UI. Hiding a button is not access
control.
