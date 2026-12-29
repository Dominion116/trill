# Trill: product requirements

**Trill** is a home-practice agent for children in speech therapy. The therapist sets the sounds a child is working on. The child practises words aloud at home, a few minutes a day. Trill listens, gives gentle feedback, and hands the therapist recordings and a progress chart before the next session.

The name: a trill is a speech sound in phonetics (the rolled "r" children practise in therapy), and the call of a songbird.

- **Hackathon:** Fly.io Hack-mas 2026, "build a personal agent with Fly.io". Rules:
  - it runs on a Sprite
  - it uses at least one Sprites connector
  - it's built during Hack-mas
- **Deadline:** **1 January 2027, 11:59 PM Pacific** (07:59 UTC on 2 January). Target 1 January, midday UTC.
- **What to submit** (Fly's Google Form):
  - name and email
  - agent name and a one-line description
  - the connectors used
  - a public GitHub repo with a licence
  - a public demo URL from the Sprite
  - a link to a post on X, Bluesky, LinkedIn or Reddit tagging @flydotio with a short demo

  A video is optional but recommended.
- **Prizes in reach:**
  - grand prize $2,500
  - second place $1,500
  - Deepgram partner prize (the Deepgram Startup Program)
  - Box partner prize ($1,500), if Box is used for real work

---

## 1. Problem and pitch

Children with speech sound disorders see a therapist for about 30 minutes a week, often less, and waiting lists are long. Progress depends on daily practice at home. Parents don't know how to run the exercises or tell whether a sound was right, so practice fades within weeks. The therapist can't hear what happened between sessions.

Trill makes home practice a short daily game that a child can do alone, and turns it into evidence the therapist can use:
- the therapist sets the target sound and the word list
- the child says each word aloud and hears a star or a gentle tip
- Trill flags the attempts that went wrong and keeps those recordings for the therapist
- the therapist sees the week at a glance and moves the child to the next step

**The trick that makes it reliable: minimal pairs.** Speech-to-text tends to "correct" a mispronounced word into a real one, so scoring sounds directly is unreliable. Trill instead uses minimal pairs, a standard therapy method: pairs of words where the error turns the target into a different real word (sink / think, sea / tea, key / tea, ring / wing, fan / pan). When a child aims for "sink" and says "think", the transcript says "think", and Trill knows exactly which error happened. Deepgram's per-word confidence is a second signal for attempts that are unclear.

**Second market (mentioned, not built):** adults practising speech after a stroke (aphasia and dysarthria). Therapists use minimal pairs there too.

## 2. Users

| User | Needs |
|---|---|
| Therapist | Set targets per child, see who practised, hear the flagged attempts, see progress by sound, move a child to the next step |
| Child (4 to 10) | Big pictures, one word at a time, a friendly voice, stars, a session over in 3 minutes |
| Parent | Start the session on a phone or tablet, see a simple weekly summary |
| Judge | Open the demo with no sign-in and try it in 30 seconds with their own voice |

## 3. Pages and addresses

- **`/` landing page:**
  - the pitch in one line: "Speech practice at home, heard by your therapist"
  - how it works in three steps
  - the minimal-pairs idea, explained with a sink and think illustration
  - privacy promises
  - "Try the demo" and "For therapists" buttons
- **`/app`:** the product.
  - `/app` sign-in for therapists (a passcode per practice) and a **Try the demo** entry that needs no sign-in.
  - `/app/therapist`: the caseload board, with each child's last practice, accuracy by sound, and flagged attempts.
  - `/app/therapist/child/:id`: targets, word lists, recordings to review, the weekly chart, "next step".
  - `/app/practice/:code`: the child's practice screen, opened from a link or QR code the therapist shares. No account for the child.
  - `/app/parent/:code`: the parent's weekly summary.
- **`/docs`:** how it works, what is stored and for how long, and how to run it.

## 4. Scope

### Must have (by 1 January)
1. **Targets and word lists.** The therapist picks a sound (s, r, k, f, l, th, sh) and a word position (start, middle, end). Trill offers a built-in list of minimal pairs with pictures, and the therapist can edit it.
2. **Practice session.** Ten words, each shown as a big picture card:
   - the child taps the mic and says the word, and the browser records a short clip
   - the clip goes to Deepgram (`/v1/listen`, pre-recorded audio) through the connector, with both words of the pair passed as key terms, or none, whichever the speech check shows is more accurate. Never the target word alone: that would push the transcript towards the right answer and hide errors
   - feedback: a star, or a gentle spoken tip for that error ("tongue behind your teeth"), read aloud by Deepgram text-to-speech (`/v1/speak`)
   - one retry per word, then move on
3. **Scoring.** Each attempt is labelled correct, the expected error (the pair word), another word, or unclear (low confidence).
4. **Flagged recordings.** Attempts labelled as errors or unclear are kept for the therapist. Correct attempts are not kept, only their scores.
5. **Therapist board.**
   - The caseload: who practised and when.
   - Per child: the flagged recordings to play back, accuracy by sound and position over the week, and "next step" (for example, from start-of-word to middle-of-word).
6. **Reports in Box.** A weekly progress report per child (PDF or HTML), filed to the practice's Box folder.
7. **Deletion.** Flagged recordings are deleted after the therapist marks them reviewed, or after 30 days. The demo deletes demo recordings after an hour. Timers do not run while the Sprite sleeps, so cleanup runs at every start and wake as well as on a timer, and an expired clip is never served, even if its file has not been removed yet.
8. **Demo profile.** A demo practice with three sample children and a week of sample scores, plus a "Try it yourself" child that anyone can use, so judges can say a word right and then wrong.

### Should have, if time allows
- Practice streaks and stickers for the child.
- Parent summary page.
- Adult mode with adult pictures and phrases.

### Won't do in the hackathon
- Clinical claims, diagnosis or replacing the therapist.
- Accounts for children, or any data about a child beyond a first name or nickname chosen by the therapist.
- Real-time streaming speech (the Deepgram connector supports pre-recorded audio, which suits one-word clips).

## 5. Demo plan

**No child's voice is used anywhere.** The demo video uses an adult voice imitating common errors, with an on-screen label: "Demo voice: an adult imitating common speech errors." Minimal pairs make this realistic, because an adult saying "think" for "sink" produces exactly the error a child would. The README presents this as a privacy feature: the demo contains no child data by design.

**The video (60 to 90 seconds):**
1. The landing page: the pitch in one line.
2. Therapist: create "Ada", target "s" at the start of words, share the practice link.
3. The practice screen: the "sun" card, said correctly (a star). The "sink" card, said as "think": a gentle spoken tip.
4. After ten words: 7 out of 10.
5. The therapist board: play the flagged clip, see the chart, press "next step".
6. Box: the weekly report in the practice's folder.
7. One line on why it runs on a Sprite (section 7).

**Live for judges:** the public URL opens the landing page. "Try the demo" leads to the demo practice. Judges can use the "Try it yourself" child with their own microphone.

## 6. Tech stack

Phase 1 (the interface, on sample data) is built **on the local PC**. From Phase 2, the code moves to the Sprite, and the service, connectors and data live only there.

| Part | Choice |
|---|---|
| Runtime | One Sprite running a Node 26 service registered as `http` on port 8080 (`sprite-env services create http --http-port 8080 -- node server/main.ts`). Node runs the TypeScript directly, so the server has no build step. The service restarts on every wake |
| Server | Fastify `^5.12.8`, `@fastify/static` `^11.0.0` (serves the built front end), clips are sent as plain audio request bodies. TypeScript `^5.9.3` |
| Front end | React `^19.3.1`, Vite `^8.3.6`, `@vitejs/plugin-react` `^6.2.1`, plain CSS. Audio recorded with the browser's MediaRecorder |
| Storage | SQLite file on the Sprite's persistent disk for practices, children, targets and scores. Flagged clips are stored as files on the disk |
| Connectors | **Deepgram** (`/v1/listen` for speech to text with word confidence; `/v1/speak` for the spoken tips). **Box** (OAuth; weekly reports filed per practice) |
| URL | The Sprite URL set to public. The app handles its own sign-in (a practice passcode); demo routes need none |

Connectors are called from the server at `http://sprite.internal/v1/gateway/<provider>/<connection_id>/<upstream path>`, with no API key and no Authorization header. The connection IDs are found at start-up with `sprite-env connectors find deepgram` and `sprite-env connectors find box`. Each connection's access policy allows only this Sprite, by name.

**Limits to respect:**
- Deepgram connector request bodies are capped at 32 MB, with a 120 s timeout. One-word clips are tiny.
- Box uploads are capped at 50 MiB.
- The Box connector can read, create folders and upload, but **cannot delete**. Trill can replace a report but never remove one, so reports hold a nickname and scores only, and the docs must say that a report is deleted in Box itself.
- Checkpoints copy the whole disk, including flagged recordings and scores that Trill later deletes. Delete a checkpoint once the update it protects has been confirmed, and never keep one for longer than 30 days.
- The gateway sometimes answers 502 for a moment, so the server tries once more.
- Box refresh tokens expire after 60 days of no use.

## 7. Why it runs on a Sprite

- **One place for a practice's data.** Children's recordings and scores sit on one Sprite's disk, not spread across services, so "where is my child's voice stored, and when is it deleted?" has a simple answer.
- **Keys never touch the machine.** Deepgram and Box are reached through connectors, so no API key exists on the Sprite. Even a bug that leaked the disk would leak no credentials.
- **Sleeps between sessions, wakes on a tap.** Practice happens a few minutes a day. The Sprite sleeps when idle and wakes when a child opens the practice link or a therapist opens the board. That fits a small practice's budget.
- **Checkpoints for safe updates.** Take a checkpoint before each deploy (`sprite-env checkpoints create --comment "before deploy"`) and restore if anything breaks, without losing the practice's data.

## 8. Plan (one phase at a time; stop and report after each)

**All interface work comes first.** Phase 1 builds every screen, every state and the demo flow on sample data, with the recorder working in the browser and results faked. Only then are the Sprite and the connectors set up, and later phases add no new screens: they connect the finished screens to real data.

| Phase | When | Work | Done when |
|---|---|---|---|
| 1. Interface (all UI) | 28 Dec | Landing page; `/app` sign-in and the "Try the demo" entry; the practice screen with picture cards, the record button, the sound check, the score labels, the spoken-tip and streak states, and the session-end screen; the therapist board, child page (targets, word lists, flagged clips, weekly report preview) and the share-code dialog; the parent page; the demo practice with 3 sample children and the "Try it yourself" child; `/docs`; empty, loading, error and "asleep, waking up" states. All on sample data, with recording working in the browser and scores faked | Every screen and state works on sample data, on a phone and a laptop |
| 2. Setup | 28 Dec | Create the Sprite; connect Deepgram and Box (access limited to this Sprite); register the service; make the URL public; deploy the Phase 1 interface; **Day-1 checks** (below) | The interface is live on the Sprite URL; checks pass, or each has a written fallback |
| 3. Speech | 29 Dec | Connect the practice screen to Deepgram transcription, minimal-pair scoring, spoken tips, flagged clips and deletion | A live session scores correctly with an adult voice |
| 4. Reports and demo data | 29 Dec | Weekly report to Box, real data behind the demo practice and the "Try it yourself" child, cleanup on wake and on a timer | A judge can try it with no sign-in |
| Buffer | 30 to 31 Dec | Fixes, testing on real phones (Safari included), recording the video, drafting the README and post | The demo works end to end on a phone and a laptop |
| 5. Ship | 1 Jan | README (problem, how it works, a "Why it runs on a Sprite" table, setup, privacy), the video, the social post tagging @flydotio, the form | Submitted |

**Speech check first.** The product depends on check 2 below, so run a small version of it (5 pairs, each said right and wrong) as soon as Deepgram can be reached, without waiting for the interface to be finished.

**Day-1 checks:**
1. Deepgram through the connector:
   - `/v1/listen` transcribes a one-word clip from the browser's MediaRecorder format.
   - Compare three settings on the same clips: no key terms, both words of the pair, and the target word alone (expected to hide errors). Use the most accurate of the first two.
   - `/v1/speak` returns playable audio.
2. Minimal-pair accuracy: record 20 pairs with an adult voice, saying each word right and wrong. Target at least 85% correct labels. Fallback: smaller lists of the pairs that work best, plus "unclear" for low-confidence attempts.
3. Box: connect by OAuth, upload one report to a folder.

## 9. Risks

| Risk | Fallback |
|---|---|
| Speech-to-text still "corrects" some errors into the target word | Use only pairs that test well on Day 1; the "unclear" label for low confidence; the therapist always hears flagged clips |
| Browser recording formats differ (Safari) | Record as WAV in the browser, or convert on the server with ffmpeg installed on the Sprite |
| The Sprite is asleep when a judge opens the link | Requests wake it (up to 60 s of start-up). Keep the service small; keep the Sprite awake on submission day if needed |
| Any concern about children's data | No child voices in the demo; nicknames only; clips deleted after review; all of this stated on the landing page |

## 10. Decisions
1. **Look:** follows a sample UI provided by the project owner.
2. **Picture cards:** a free icon or emoji set with an open licence, credited in the README.
3. **No demo (29 December):** this replaces every mention of a demo practice, sample children and “Try it yourself” above. The landing page has three doors: “I’m here to practise”, “I’m a parent” and “I’m a therapist”. A child must type a nickname, and nothing exists before that. The practice made on that device is deleted a day after its last use, unless somebody gives it a name and a passcode. A therapist can also create an empty practice and send a practice link and a parent’s link for each child.
4. **Undo:** a recording marked as heard stops playing at once and is deleted a minute later, so that a mistake can be undone.
5. **Hear the word:** read by the browser's own voice, because Deepgram's voice is unclear on some single words, such as "key". Deepgram reads the full-sentence tips.
6. **Reports:** a one-page PDF, filed under `Trill reports / <practice>` in Box. The therapist can file one at any time, and a Sprite automation files one for every child who practised, each Sunday at 18:00 UTC. Reports show the child’s nickname. A practice has to be saved before a report can be filed, and there is an hourly limit.
