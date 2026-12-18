# Daily English Software Requirements Specification

**Version 1.0** for the [18 December 2026 source baseline](https://github.com/HungStayDeepTry/dailyRoutine/tree/7cf925819a81b5835a96aa4641a44ee43dc75d2a). This edition describes the implemented web application. The [public site](https://hungstaydeeptry.github.io/dailyRoutine/) uses the GitHub Pages deployment.

## 1. Purpose and scope

Daily English gives Vietnamese speakers a daily English routine that fits their work schedule. A learner can study for ten minutes on a busy day, return to an unfinished topic later, or spend an hour practicing conversation during a longer session. The product tracks work completed, phrases due for review and short examples of language use.

The main unit of progress is a **topic at one proficiency level**. A **run** begins when the learner starts that topic and ends after all five activities are complete. A run may span several dates. A **notebook** holds a learner’s profile, work, cards and conversation history. An **activity** is one part of the plan, such as reading. A **turn** is one contribution to a conversation.

### Readers and decisions

| Reader | Decision supported by this specification |
| --- | --- |
| Product owner | Which behavior belongs in the current release, and which expectations still need measurement? |
| Developer | Which state, component and interface must change together when a rule changes? |
| QA reviewer | What inputs, observable outcomes and recovery paths establish acceptance? |
| Maintainer | Which deployment serves a learner, where does data go and what can be rolled back safely? |

### How to read the requirements

The identifiers in sections 2–6 describe behavior a compatible release must preserve. Sections 7–9 give the architecture, data dictionary and interface contracts. Section 10 distinguishes quality requirements from proposed measurements. Section 11 maps requirements to acceptance scenarios. Section 12 covers release and recovery.

The interface uses Vietnamese labels. The four primary views are **Today** (Hôm nay), **Chat** (Trò chuyện), **Practice** (Luyện tập) and **Progress** (Tiến độ). A learner can use a guest profile, a Google account on Pages, or a separately hosted single-owner deployment.

**Scope boundary.** The baseline provides individual self-study. Class rosters, teacher dashboards, certified language scores, guaranteed offline startup and guaranteed AI response times are outside its scope. AI feedback is advisory. The application calculates completion and comprehension scores using explicit rules.

## 2. Daily plan and topic library

The [planner](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/data.ts) calculates the schedule. The [application shell](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/App.tsx) holds the active plan and records completed work.

**PL-01** The learner can set a nonblank display name up to 20 characters, a proficiency level, a phase, a default intensity for each phase, a voice and a speed. New profiles start at Intermediate, Work, Moderate, Heart and 1.0× speed. Both phases start at Moderate. Speed runs from 0.6× to 1.4× in 0.1 steps.

**PL-02** A change to today’s intensity applies only to the current local date. Changing the phase or its active default updates today’s intensity. Editing the voice alone preserves today’s override. The allocation below sets practice targets and controls deck size and the number of follow-up questions. Elapsed time alone never completes a lesson.

### Daily allocation in minutes

| Phase | Intensity | Total | Review | Listen | Speak | Read | Write |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Work | Light | 10 | 1 | 2 | 5 | 1 | 1 |
| Work | Moderate | 20 | 2 | 4 | 10 | 2 | 2 |
| Work | Intensive | 30 | 3 | 6 | 15 | 3 | 3 |
| Break | Light | 60 | 5 | 15 | 25 | 8 | 7 |
| Break | Moderate | 90 | 10 | 20 | 40 | 10 | 10 |
| Break | Intensive | 120 | 10 | 25 | 60 | 10 | 15 |

Work means currently employed. Break means a period between jobs. The longer plan groups review and listening in the morning and the remaining activities in the afternoon. Learners can open activities in any order.

**PL-03** Today loads the saved plan for the local calendar date. On a new date, the planner examines the most recent earlier plan. It resumes an incomplete run or advances one topic after completion, wrapping from the last topic to the first. A new learner starts with *At the coffee shop*. The main action opens the first incomplete activity. At five of five it offers another topic.

**PL-04** The learner may switch topics or levels and return later. Each topic and level retains its own completed activities. An open lesson keeps its original plan across changes from another tab. Finishing an activity records at least one second of visible time. Repeating the same activity on the same date, topic and level adds duration, replaces the saved result and counts once.

**PL-05** Both topic selectors support category filters and case-insensitive search, including Vietnamese without accents. The [library](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/Panels.tsx#L250-L377) shows the match count, description and level. A preview shows the goal and phrases. Selecting a topic for today changes the plan. Starting a role-play from the preview opens separate practice.

### Curriculum coverage

The [curriculum](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/lessons/curriculum.ts) and [additional units](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/lessons/additions.ts) define 36 topics. Each offers Beginner, Intermediate and Advanced material, giving 108 lesson variants and 216 phrase cards. The table uses short descriptions so a reviewer can locate each situation.

| Category | Four situations |
| --- | --- |
| Daily life | Ordering coffee, buying groceries, dining with friends, renting an apartment |
| Work | Rescheduling a meeting, reporting progress, giving feedback, handing over work |
| Social interaction | Making weekend plans, catching up, making introductions, declining invitations |
| Travel | Taking a train, checking into a hotel, catching a connecting flight, asking for directions |
| Technology | Restoring connectivity, reporting a bug, demonstrating an app, sharing photos |
| Entertainment | Choosing a film, going to a concert, joining a book club, playing board games |
| Personal growth | Building a habit, planning study, managing distractions, tracking a goal |
| Interviews | Attending an interview, introducing yourself, resolving team conflict, negotiating an offer |
| Problem solving | Finding a delivery, requesting a refund, recovering a lost bag, booking a repair |

**Worked example.** On Monday, a learner chooses Work Light and completes review and listening. On Wednesday, with no Tuesday session, the same topic resumes at two of five. The default Work Moderate plan now allocates ten minutes to speaking. If the learner finishes all remaining activities, the next new daily plan advances to the following topic.

## 3. Review, listening, reading and writing

### Flashcards and spaced review

**RV-01** The [review deck](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/lessons/Review.tsx) takes a snapshot when opened. Due cards come first, ordered by due date and retry time. Today takes up to twice the planned review minutes in due cards. Progress opens the entire due queue. New cards becoming due during a session wait for the next deck.

**RV-02** With no due cards, Today offers unseen phrases from the current topic and level. If all are saved, it offers practice with the same phrases. Progress offers the saved notebook for extra practice. Extra practice preserves the schedule. Completing Today’s deck or a due deck from Progress earns review credit. Unscheduled notebook practice alone earns none.

**RV-03** Learners can flip a card, reverse languages when a translation is available, hear the phrase and inspect its meaning. Curriculum cards include American IPA, a usage example and a translation. Once the back is visible, keys 1–4 select a rating for a scheduled card. Each rating persists immediately, even on early exit. Review completion requires the final card.

| Rating | First review | Next interval for an existing card |
| --- | --- | --- |
| 1. Again | 10 minutes | Reset the interval to zero and schedule an exact retry in ten minutes. |
| 2. Hard | 1 day | Round 1.3 × the previous interval up to a whole day, with a minimum of one day. |
| 3. Good | 3 days | Double the previous interval, with a minimum of three days. |
| 4. Easy | 7 days | Triple the previous interval, with a minimum of seven days. |

Day-based intervals use local dates and stop at 365 days. For an interval of four days, Hard, Good and Easy yield six, eight and twelve days. Again at 23:55 becomes due at 00:05 the next day.

**RV-04** The notebook identifies a phrase by its trimmed, lowercase English text. Saving an existing phrase must preserve its schedule. The Today phrase widget can add a card due today or remove it. A phrase selected inside a lesson is committed on completion and starts due the following day.

### Comprehension and writing

The [lesson engine](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/lessons/index.tsx) uses the selected stage’s audio, passage, quizzes, writing prompt, sample and two phrases. Every multiple-choice question has one authored answer and two alternatives. The presentation shuffles them.

**LS-01** Listening unlocks the choices when playback starts or the learner opens the transcript. A click that only starts buffering must leave the choices locked. Reading displays the passage immediately. The first submitted choice locks that question and reveals feedback.

**LS-02** After the quiz, listening uses typed dictation and reading uses word ordering. Take the first eligible sentences, up to the activity minutes divided by four and rounded down. An eligible sentence contains at least three words. A shorter exercise can therefore consist solely of the quiz.

**LS-03** Compare answers after normalizing case, punctuation and spacing. Dictation also handles selected contractions, Wi-Fi, dollar amounts and number words from zero through twenty. For example, “$3” matches “three dollars” and “we’re” remains distinct from “were”. Word ordering requires every token. The final action saves 100 × correct answers divided by total questions, rounded to the nearest integer. Two correct out of three yields 67%.

**LS-04** The learner can request another exercise before answering. Local generation builds a phrase-recognition question from generated text. The Worker requests a structured passage and quiz. Reject invalid or unchanged material and leave the current exercise usable. A new valid listening task must load its own audio.

**WR-01** Save the draft by topic and level as the learner types, up to 4,000 characters. Show a word count, a suggested sentence count and an optional spoken sample. A writing slot of seven minutes or more asks for a personal detail. A blank response cannot finish. Completing a nonblank draft saves the trimmed answer and clears that draft. AI review is optional and supplies no numerical grade.

## 4. Speaking and AI assistance

**SP-01** The [conversation screen](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/Talk.tsx) supports free conversation, role-play, quick responses, shadowing, pronunciation, debate and interviews. Starting from Today associates the session with the speaking activity. Starting from Chat or a topic preview creates independent practice. Changing the scenario starts a fresh conversation. The routine topic stays fixed. In keyboard mode Enter sends and Shift+Enter adds a line break.

**SP-02** With microphone permission, the learner speaks, pauses and hears a reply. After playback, the app listens again without opening the text thread. Interrupt stops the reply and returns control to the learner. Keyboard stops microphone capture and exposes the text thread. A learner who denies microphone permission must still be able to type.

**SP-03** Ignore blank input. Save a learner’s message before requesting an answer. A retry after a failed request must reuse that message. End awards routine speaking credit only after a new learner contribution other than a correction request. A typed contribution qualifies. A greeting from the tutor, copied history or a correction request alone does not qualify.

**SP-04** Keep ordinary dialogue separate from explicit correction requests. “Correct my last sentence” targets the latest learner contribution. A conversation-wide request can draw on up to 20 learner contributions. Feedback excludes personal memory and leaves a pending attachment available for the next regular message. Sample dialogue remains available when local AI cannot load, with limited features.

**SP-05** For a [pronunciation comparison](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/voice/pronunciation.ts), use an English phrase up to 12 words and 120 characters and a recording up to 12 seconds. Reject silence or excessive length. Compare the learner’s audio with a synthesized reference and identify sounds to practice. Changing the phrase invalidates the old result. This is coaching for one recording, with no effect on the comprehension score.

### Using a reference document

**SP-06** In keyboard mode the [attachment editor](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/Attachment.tsx) accepts JPEG, PNG, WebP, GIF or PDF. The learner selects one PDF page. For text pages, review or edit the extracted text and choose an excerpt. For a scan or image on Pages, run local text recognition or request an image description, then review it before attaching. The editor limits text to 10,000 characters. Sending a file alone requests a read-aloud. The reference stays active until removed or the session resets.

A useful input is a short, anonymized interview question. Local chat uses the first 900 characters of the selected excerpt and up to the last 450 characters of each of five recent messages. In the Worker deployment, the browser can send an image preview reduced to a maximum side of 1,600 pixels. The learner should remove names and confidential details from both the excerpt and the visible image.

## 5. Progress, history and reports

**PR-01** Mark a local date active when it has a completed activity. The Today calendar runs Monday through Sunday. Count consecutive active dates backward from today, or yesterday if today is empty. Chat alone can contribute to study time without extending the streak. A gap of one inactive day before the starting date ends the count.

**PR-02** The [Progress view](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/Panels.tsx#L379-L554) defaults to seven calendar days including today. The learner can select one, seven or thirty days. This changes the statistics. The history lists remain available across dates.

| Measure | Calculation and interpretation |
| --- | --- |
| Study time | Add recorded activity durations and separate conversation time. Finishing routine speaking clears its separate time entry to avoid counting the same session twice. |
| Speaking time | Sum recorded speech durations on learner turns. Typed replies may count as replies but contribute no speech seconds. |
| Replies | Count new learner messages, excluding feedback requests and copied context from continued conversations. |
| Reaction time | Average available learner reaction samples to one decimal place. This measures the learner’s response, independent of AI generation speed. |
| Accuracy | Round the arithmetic mean of scored activities. Scores of 100% and 67% give 84%. Unscored writing has no effect. Show a dash for missing measurements. |

**PR-03** A seven-day report requires at least one completed activity or eligible reply. Local reporting uses measured totals and selects the weakest score below 100%, otherwise speaking. AI contributes a practice question. If the question is unusable, ask “What would you say in this situation?” The Worker can receive up to 35 results and 12 conversation summaries or topics. Save the report under today’s date. Cancel an in-flight request when the date or selected range changes.

**PR-04** Continuing a chat copies history as context while preserving the original. Confirming deletion removes that chat and its separate time entry. Learners can forget a summary independently of deleting its chat. A personal note accepts 900 characters. The app combines notes and up to three recent summaries within a 1,800-character memory budget for ordinary dialogue. The [local model](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/local/chat.worker.ts) uses only the first 220 characters of that background.

## 6. Accounts, synchronization and appearance

**AC-01** On GitHub Pages, restore [Google sign-in](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/google.ts) before selecting the active notebook. Guest and Google notebooks have separate browser keys. Changing identity reloads the app. Sign-in alone leaves guest work separate. When a signed-in browser has no cached notebook, wait for the initial sync attempt before presenting its data.

**AC-02** The [account panel](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/Account.tsx) offers an explicit guest import. Confirm the target account. Copy only live guest entries whose keys are absent in the destination. Preserve both the guest copy and account deletions. For example, if the account has deleted a card, importing an older guest copy must leave that card deleted.

**AC-03** Save changes locally first. For a connected notebook, schedule a sync after one second without new edits. Retry on reconnection, on manual request and on focus when changes are pending or the last sync is over 30 seconds old. Allow one sync at a time. On a version conflict, read again and merge, with at most three attempts per cycle.

**AC-04** A remote operation has a 15-second client deadline. A timeout can leave the result uncertain. Show a warning and preserve pending work for another sync. Before signing out, attempt a final sync and warn about pending or unsaved edits. Only discard a synchronized account cache if it still matches the saved copy. Signing out returns to the guest notebook.

**UI-01** The [theme switch](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/ThemeToggle.tsx) follows the operating system until the user chooses light or dark. Each toggle updates the accessible switch state, restarts an 850 ms scale animation on the main content and saves the browser preference under `daily-english.theme`. Reduced motion disables the animation. Other tabs on the same origin reflect changes. A blocked storage write still permits a temporary theme change.

## 7. System architecture and audio delivery

The application is a React 19 and TypeScript single-page client built with Vite. The browser owns the learning rules. A change to an answer key, interval or streak calculation belongs in the client. The deployment determines where AI inference and remote storage run.

| Deployment | Conversation and recognition | Persistent learner data |
| --- | --- | --- |
| Public Pages, guest | SmolLM2 in a browser worker. Browser recognition or local Whisper. | The current browser’s guest notebook. Clearing site data can erase the only copy. |
| Public Pages, Google | Same on-device generation as guest mode. Sign-in adds sync. | A separate local cache and one Firestore document for each Google user. |
| Private Worker | Workers AI runs Gemma for replies and Whisper for speech segments. | Local copy plus the owner’s D1 row, after Cloudflare Access verification. |

### From a spoken turn to a reply

The [recognizer](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/voice/listen.ts) requires a permitted microphone on HTTPS or localhost. On Pages, browser recognition sends final English results to the app and may send audio to the browser vendor. If unavailable, the fallback detects speech in the browser and transcribes it locally. The private deployment sends detected segments to its Worker.

Voice activity detection accepts speech from 160 ms and uses 960, 544 or 416 ms of closing silence for Beginner, Intermediate or Advanced. Segments are capped at 24 seconds locally and 110 seconds on the Worker path. Native browser recognition determines its own end of speech. The silence setting accounts for only one part of perceived delay.

Ordinary replies can begin playing as short chunks arrive. Local listening pauses during playback to avoid transcribing the tutor. Interrupt cancels the current output. In voice mode, the next turn can begin after playback. Opening the keyboard or ending the session stops capture.

### Audio assets and caching

| Source | Selection and recovery |
| --- | --- |
| Built-in listening | The [recording index](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/lessons/recordings.json) maps 108 passages and 255 dictation clips to MP3 assets. Prepare the current text. A playback error or five seconds without a start triggers synthesis. |
| Phrases and generated text | The [lesson player](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/lessons/useLessonAudio.ts) uses synthesis when no matching recording exists. Heart is the default. The device voice can be selected directly or used when Heart fails. |
| Reusable synthesized speech | Key by model, voice, speed and text. The [IndexedDB cache](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/voice/audioCache.ts) stores 16-bit audio in `daily-english-audio`. Evict the least recently used clips above 100 MiB of sample data. |
| Private speech | Keep generated chat and attachment playback in memory. Replaying a private answer must not insert it into the persistent clip cache. The text conversation has a separate retention policy. |

### First-use download planning

The [local runtime](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/local/index.ts) loads on demand. SmolLM2 and its runtime need about 390 MB and Heart about 95 MB. The first default conversation can therefore require about 485 MB. Additional features can fetch separate models for local recognition (60 MB), Florence-2 image processing (280 MB) and Eigo pronunciation analysis (175 MB). These estimates describe model transfers. They are independent of the 100 MiB synthesized clip budget.

## 8. Notebook schema and conflict resolution

The [notebook store](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/src/store.ts) keeps a map in localStorage. Pages prefixes `daily-english.v1` with the deployment base and appends `:google:` plus the user ID for a signed-in notebook. Every record contains `at`, an integer timestamp in milliseconds, and `value`. A null value marks a deletion. Dates in keys use the learner’s local YYYY-MM-DD.

| Key pattern | Stored value and lifecycle |
| --- | --- |
| `profile` | Name, phase, intensity defaults by phase, level, speed and optional voice. |
| `plan/day` | Topic ID, phase, intensity and level. A legacy level can disambiguate older completion records. |
| `done/day/topic/kind/level` | Date, topic ID, activity, level, note, accumulated seconds and optional score. Older compatible records may lack the level suffix. |
| `finished/day/topic/level` | A value of 1 marks completion of the five activities for this run. |
| `draft/topic/level` | Writing text until submission. Changing levels leaves the other draft intact. |
| `card/english` | English, Vietnamese, local due date, optional exact retry timestamp and interval in days. |
| `chat/id` | Topic, mode, date, messages, copied context count and optional summary. Messages may carry a filename, feedback flag, speech seconds and reaction milliseconds. |
| `time/id` | Active conversation seconds kept separately from a completed speaking activity. |
| `memory` and `report/day` | The learner’s saved note and a dated weekly report, respectively. |

### Merging two devices

An edit uses the later of the current clock and the prior timestamp plus one millisecond. The newer entry wins for each key. Equal timestamps favor a deletion. For two live values at the same timestamp, the lexicographically larger serialized value wins. A merge preserves unrelated entries. Simultaneous edits to the same draft resolve to a single whole draft.

For example, device A records listening and device B edits a draft while offline. A sync must keep both keys. If B also edits the same draft as A, only the winning draft survives. A stale remote version triggers another read and merge before writing. Incorrect device clocks can influence which value wins.

### Storage boundaries

The [Firestore rules](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/firestore.rules) permit a matching Google user to get, create and update `notebooks/{uid}`. They deny listing and whole-document deletion. The only fields are `state`, a JSON string, and `version`, an integer starting at 1 and increasing by one per update. The client checks the state against 950,000 UTF-8 bytes. An oversized notebook remains local with a synchronization error.

The notebook can contain typed text, transcripts, filenames, feedback and summaries. A reply can quote a document. Raw microphone recordings and original uploaded files stay out of the notebook. Removing a local browser copy does not erase synchronized records. A card or chat deletion leaves a marker for future merges.

## 9. Optional Worker API contract

The following endpoints belong to the private deployment. Pages uses the Firebase SDK for account data. The [Worker router](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/worker/index.ts) validates a Cloudflare Access RS256 token against the configured team issuer, audience, expiry and owner email. Except for status, the routes require the owner. A supplied Origin on a non-GET request must match the Worker origin. The local development bypass applies only on loopback.

| Method and path | Input | Successful response |
| --- | --- | --- |
| GET `/api/status` | No body. The router allows a status check before owner verification succeeds. | JSON with `sync`, `ready`, `used` and `limit`. Sync requires the owner and DB. Ready also requires AI. |
| GET `/api/state` | No body. Read the single owner record. | JSON with decoded `state` and integer `version`. The initial pair is null and 0. |
| PUT `/api/state` | JSON object with `state` as an object and `version` as the expected nonnegative integer. Body limit 1,900,000 bytes. Reject embedded media data URLs. | Update only the matching version. Return the new `version`. A stale version returns 409 without overwriting data. |
| POST `/api/transcribe` | Binary mono PCM16 WAV, 44-byte header, 8–48 kHz, up to 120 seconds. | JSON with trimmed `text` from Whisper large v3 turbo. |
| POST `/api/chat` | JSON up to 2,500,000 bytes. Provide a nonempty `messages` array of user or assistant turns with role and content. | Stream UTF-8 plain text from Gemma. Do not cache the response. |

The [AI handler](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/worker/ai.ts) supports talk, feedback, exercise, summary and report modes. Topic accepts 500 characters and level accepts 80. Memory and document context are reference text. A JPEG, PNG or WebP image can attach to the final user turn for modes other than summary and report.

**Example write.** For a newly initialized private notebook, sending `{"state":{},"version":0}` returns `{"version":1}`. Repeating the original request returns 409. Re-read the notebook and merge pending changes before retrying. This example assumes an empty development database.

**Failures.** The JSON error field contains a user-facing message. A 400 indicates invalid input, 401 missing owner access, 403 an origin mismatch, 404 an unknown route or method, 413 excessive size and 415 an incorrect JSON media type. A 429 indicates a usage limit. A 503 indicates unavailable storage or service. Preserve unfinished work and avoid repeated automatic requests on quota errors.

### Estimating a 60-minute conversation

The [D1 migration](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/migrations/0001_learning.sql) creates one learner row and a daily usage table. The [budget logic](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/worker/quota.ts) estimates a shared 10,000 Neurons per UTC day. At 70% usage, ordinary chat reduces its history from ten messages to four and output from 320 to 160 tokens. Requests with images or prompts over 16,000 estimated bytes face a 9,000-Neuron reservation ceiling. An interrupted stream may retain its estimate.

The Worker reserves 46.63 Neurons per minute of submitted speech, rounded up per clip. Thirty one-minute clips reserve 1,410 Neurons for transcription alone. Replies, summaries and other AI work add to that amount. A 60-minute plan specifies study time. The available conversation length depends on how much audio the learner sends and how much text the model generates. Pages has no Worker budget.

## 10. Quality requirements and measurement

| ID | Required outcome | Evidence for release |
| --- | --- | --- |
| NQ-01 | Playback state follows audible output. Stopping preparation or changing material must prevent late playback of obsolete text. | Record the sequence of prepare, play, cancel and fallback events for a recorded passage and a generated reply. |
| NQ-02 | The learner can finish authored comprehension and writing tasks when AI is unavailable. A failed sync leaves locally saved changes available. | Use an already loaded client, interrupt AI loading and disconnect sync. Reopen the same learner’s work before reconnecting. |
| NQ-03 | Keep account data isolated and omit raw attachments and recordings from synchronized state. | Inspect synthetic notebook data and verify access boundaries with two emulator accounts. Use disposable data only. |
| NQ-04 | Provide text alternatives to voice and keyboard controls for review. Respect reduced motion and keep the selected theme readable. | Check both themes, transcript access, focus, Space to flip, number keys to rate and keyboard chat on a narrow and a wide screen. |

### Proposed latency study

Measure cold startup separately from repeated use. On a phone and a laptop, record browser, hardware, connection, voice, recognition method, proficiency and cache state. Use one fixed passage and a short conversation prompt. For a cold run, record model download size and time to readiness. For 30 warm attempts per configuration, report the median, 95th percentile, failures and cancellations.

For listening, measure Play to first audible sample. For speech, measure the end of the learner’s last word to the first audible tutor sample. Split the latter into silence detection, transcription, generation to first speakable phrase and audio startup. Use a local recording with synthetic content to verify the endpoints. The reaction metric on Progress cannot supply these timings.

**Decision pending.** Establish acceptable targets by device class after collecting the baseline. The five-second MP3 fallback controls recovery. It does not establish the typical playback delay. No performance figures in this specification represent measured production results.

## 11. Acceptance scenarios and traceability

These are manual acceptance criteria for a release candidate. They do not record completed testing. Start with an empty browser profile, the Pages build and synthetic data unless a row specifies another setup. Use a controlled local calendar for date changes and separate disposable accounts for sync. Record build, environment, observed result and evidence for each case.

| Case and coverage | Setup and action | Expected result |
| --- | --- | --- |
| A01 PL-01, PL-02 | Open a new profile. Choose Work Light for today, change voice, then select Break Intensive. | Start at Work Moderate, 20 minutes. Light stays at 10 after the voice change. Break Intensive shows 120 total and 60 for speaking. |
| A02 PL-03, PL-04 | Finish two activities on Monday. Switch levels and back. Skip Tuesday. Complete the run Wednesday and open Thursday. | Two checks return on the original level. Wednesday resumes at two of five. Thursday advances one topic. Repeating one activity never adds a sixth check. |
| A03 PL-05 | Filter Technology. Search for “ket noi” in the Vietnamese descriptions. Preview a result and start role-play. | The category contains four topics before search. The connectivity topic matches “kết nối”. Role-play leaves the Today topic unchanged. |
| A04 RV-01, RV-03 | Prepare four due cards in Work Light. In Today, rate the first Again at 09:00, then leave. | The deck initially contains the earliest two. The first card stays saved, absent at 09:09 and due at 09:10. No completion on early exit. |
| A05 RV-02, RV-04 | Save a phrase, rate it Good and finish its deck. With no cards due, practice it in Progress. Save it again when completing the matching lesson. | The same normalized phrase has one entry, due in three days. Extra practice leaves the date intact and grants no additional review credit. |
| A06 LS-01, LS-02, LS-03 | In Break Light, start Beginner coffee listening. Choose “Three dollars”, transcribe the price correctly and miss the final question. | Choices unlock on sound or transcript. The answer locks. “Good morning!” is too short for dictation. Two of three answers earn 67%. |
| A07 LS-04, NQ-01 | Request another exercise, cancel while loading, then try an unchanged response. Finally load a valid replacement and play it. | The original stays usable after cancellation or rejection. Only the accepted replacement can speak after the change. |
| A08 WR-01, NQ-02 | Cancel an AI download. Type a draft, reload and try to submit spaces before sending a sentence. | Draft text survives reload. Whitespace cannot finish. The sentence saves without a score and the draft clears. |
| A09 SP-01, SP-02, NQ-01 | Allow the mic, take two turns, interrupt a reply and switch to Keyboard. Repeat with permission denied. | Voice mode cycles without forcing the text thread open. Old audio stops. Keyboard turns capture off and remains usable after denial. |
| A10 SP-03, SP-04 | Start routine speaking. Ask for an opening and feedback only. Then send a normal typed turn, let the request fail and retry. | Opening and feedback alone cannot earn credit. One learner line survives retry. Ending after that line earns speaking credit. |
| A11 SP-05, SP-06 | Type 13 words into pronunciation practice, then shorten the phrase. Change a scanned PDF page during recognition and attach an edited excerpt. | Block recording until the phrase fits. Only the current phrase and page may return results. The selected excerpt supplies the next prompt’s context. |
| A12 PR-01, PR-02 | Use two scored entries of 100 and 67 yesterday and a typed chat today. Compare the one-day and seven-day views. | Today has no score or activity check. The streak still includes yesterday. The week shows 84% accuracy. Typed replies add no spoken seconds. |
| A13 PR-03, PR-04 | Request a weekly report and change the range. Continue a prior chat, add one reply, then forget its summary. | The pending report cannot overwrite the new view. Only one reply is new. Forgetting a summary preserves the conversation. |
| A14 AC-01, AC-02, NQ-03 | On emulators, sign in as A with a guest card, import it, delete it and import again. Attempt to read A’s notebook as B. | First sign-in leaves guest data separate. A sees the card only after import. Reimport respects deletion. B cannot read A’s data. |
| A15 AC-03, AC-04, NQ-02 | Edit different keys on two devices offline. Reconnect with a stale version. Then exceed the Firestore client limit. | Both changes survive the version retry. A 950,001-byte state shows a sync error. Pending local work survives a sign-out warning. |
| A16 UI-01, NQ-04 | Use two tabs and reduced motion. Toggle dark mode, reload, then flip and rate a review card with the keyboard. | The tabs agree and the setting survives reload. Scaling is disabled. Space reveals the back and keys 1–4 act only after reveal. |
| A17 NQ-03, Worker API | In a private test deployment, retry a stale write, supply invalid WAV data and request generation without enough budget. Inspect a synced notebook after using a file. | Expect 409, 400 and 429 respectively. The stored notebook may include a filename and quoted text. No raw file or audio is present. |
| A18 LS-01, LS-02, LS-03 | In Break Light, open Beginner coffee reading. Choose “At the counter”. Rebuild “Your order is ready.” and “One small iced latte to go.” | Two word-order tasks follow the quiz. Check stays disabled until every word is placed. Three correct answers earn 100%. |
| A19 PL-03, PL-04 | Complete all five activities on the last topic. Repeat reading that day with a different score. Return on the next local date. | The reading entry keeps both durations and the latest score. The completed count stays at five. The next plan starts at the coffee shop. |
| A20 NQ-01, NQ-02 | Delay the MP3 start for more than five seconds with Heart ready. Repeat and press Stop during preparation. Then select the device voice. | The first attempt uses synthesis once. The stopped attempt stays silent even when the MP3 arrives. Device voice bypasses the recorded clip. |

## 12. Release, recovery and maintenance

### Build and deployment checklist

Use Node.js 24 and the pnpm release pinned in [package.json](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/package.json). From the repository root run `pnpm install --frozen-lockfile`, then `pnpm check`. Start local development with `pnpm dev`. A default local build exercises browser storage. Use the actual Pages mode when reviewing account behavior.

| Change | Release action and evidence |
| --- | --- |
| Public web client | Run `pnpm exec vite build --mode pages --base /dailyRoutine/`. The [Pages workflow](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/.github/workflows/pages.yml) publishes `dist/` on updates to main. Check the project path, a fresh guest plan and a recorded lesson. |
| Authentication or rules | Use Java 21 and the Firebase CLI with the emulator commands in the [setup guide](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/README.md). Verify A14 and A15. Publish Firestore rules separately. Confirm the authorized domain and Google provider. |
| Curriculum or audio | Review all three levels, two phrases per variant, quiz keys and eligible sentences. Use the [recording script](https://github.com/HungStayDeepTry/dailyRoutine/blob/7cf925819a81b5835a96aa4641a44ee43dc75d2a/scripts/render-listening.mjs) with Node 24 and FFmpeg for changed text. Verify each index path resolves to the intended MP3. |
| Private Worker | Configure the D1 database ID, DB and AI bindings, apply the migration and configure Access for the owner. Set `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `OWNER_EMAIL` as secrets. Confirm status and owner access before use. Keep `LOCAL_DEV` off deployed hosts. |

### Recovery decisions

**Audio regression.** Check whether the app selected a recorded clip, Heart or the device voice. Compare the current passage with the recording index, confirm the Pages base path and check for a playback error. Compare cold and warm runs before attributing a delay to model inference.

**Sync incident.** Preserve the affected browser profile. Identify the active account and the last confirmed remote version. For a conflict, fetch and merge before writing. For a size error, review storage growth with the learner before removing any history. Clearing site data can destroy guest work and unsynchronized edits.

**Rollback.** Revert the faulty client change through version control and republish the last compatible build. Treat Firestore rules, Worker code and the D1 schema as separate releases. Check that the previous client can read current notebooks before switching back. Validate an existing notebook, a fresh profile and one saved activity after recovery.

**Maintenance.** Update both root documents together whenever a requirement, key, limit or deployment changes. Keep stable requirement IDs and revise the matching acceptance cases. The product owner still needs to decide whether to offer user-controlled notebook export and how to handle growth near the Firestore limit.
