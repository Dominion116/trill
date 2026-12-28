<div align="center">

<img src="./public/art/bird.webp" alt="" height="96" />

# Trill

**Speech practice at home, heard by your therapist.**

![Runs on Fly.io Sprites](https://img.shields.io/badge/Runs_on-Fly.io_Sprites-846b9c?style=flat-square)
![Node version](https://img.shields.io/badge/Node.js->=24-3c873a?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=flat-square&logo=typescript&logoColor=white)

[Try the demo](https://trill-busgz.sprites.app) • [Test it](#test-it-yourself) • [How it works](#how-it-works) • [Why a Sprite](#why-it-runs-on-a-sprite) • [Privacy](#privacy) • [Get started](#get-started)

![A practice card shows a ring. Trill heard "wing", gives a tip and offers another try.](./docs/practice.png)

</div>

Children with speech sound disorders often see a therapist for about 30 minutes a week, and progress depends on what happens at home in between. Parents cannot always tell whether a sound was right, and the therapist cannot hear the practice.

Trill is an agent that fills that gap. A child says ten words aloud, and Trill listens, scores each one and offers a gentle tip. The therapist then hears only the tries that went wrong, and gets a report every week.

Trill was built for Fly.io Hack-mas 2026.

## Test it yourself

You need a microphone and about five minutes. The demo needs no account, and it uses the real listening and scoring. Only the children in it are made up.

**As a child**

1. Open the [demo](https://trill-busgz.sprites.app), choose **Try a word**, then **Try a full practice session**.
2. Choose **Let's go**, allow the microphone, say hello and choose **Start**.
3. Say each word on its card. When you see the ring, say "wing". Trill notices the slip and gives you a tip.
4. Finish the ten words to see your stars.

**As a therapist**

5. Choose **See what a therapist sees after this session**. Find **Guest** on the board and play back your slips.
6. Open Ada's page and choose **File it in Box** to file her report.
7. Go back to the board, choose **Add a child**, pick a sound and open the practice link that you get. That child's tries now show on your board.

**As a parent**

8. On the board, choose **Share link** beside any child, then **Parent's summary**.

Each visitor gets a private copy of the sample practice, so nobody else can hear you or change what you see. Your recordings are deleted after an hour, and your copy a day after your last visit.

> [!NOTE]
> There is no public sign-up, because a real practice holds children's recordings. The **Sign in** page is for practices that were [set up on the server](#get-started). Children and parents never sign in. They open the link that their therapist sends.

The same app is also at [trillspeech.pages.dev](https://trillspeech.pages.dev), which passes every request to the Sprite.

## How it works

Speech-to-text often "corrects" a mispronounced word into the word it expected, which would hide the very errors a therapist needs to hear. Trill avoids this with **minimal pairs**, a standard therapy method. Every card has a partner word that the usual slip turns it into:

| The card | A usual slip | What Trill learns |
|---|---|---|
| key | tea | The k came out as t. |
| ring | wing | The r came out as w. |
| ship | sip | The sh came out as s. |

If the card says "ring" and the transcript says "wing", Trill knows which error happened. It also accepts words that sound the same, such as "T" for "tea", and it asks for another try when it is unsure.

```mermaid
flowchart LR
  child([Child's phone]) -- short clip --> trill
  subgraph sprite [One Fly.io Sprite]
    trill[Trill server] --- db[(Scores and flagged clips)]
  end
  trill -- speech to text, spoken lines --> deepgram[Deepgram connector]
  trill -- weekly PDF reports --> box[Box connector]
  therapist([Therapist's board]) --> trill
```

![The therapist's board lists each child, with the tries that need hearing.](./docs/board.png)

## Made for children who are still learning to read

Trill is for children aged 4 to 10, and many of them cannot read yet. Their screens are written and spoken for them:

- **The words are easy.** Each sentence holds one idea and has eight words or fewer in the feedback and tips. A test checks this on every change.
- **Trill reads the screens aloud.** It speaks the instructions, every new word, the tips, the praise and the final score, in a natural voice from Deepgram.
- **The tips use things that children know.** For the r sound, Trill says "Pull your tongue back. Growl like a lion."
- **Nobody fails.** A child who earns no stars still hears "Well done! You tried so hard."
- **Adult text is kept apart.** Notes for parents begin with "For grown-ups", and a problem screen asks the child to fetch one.

Parents and therapists have their own pages, which are written for adults.

## Why it runs on a Sprite

| What Trill needs | How the Sprite provides it |
|---|---|
| **One home for sensitive data** | The scores and flagged recordings sit in one SQLite file and one folder on the Sprite's own disk. |
| **No keys to leak** | Deepgram and Box are reached through [connectors](https://fly.io/sprites). The gateway adds the credentials, so the Sprite never holds an API key. |
| **Low cost for a small practice** | Practice takes a few minutes a day. The Sprite sleeps in between and wakes when a child opens their link. |
| **Work that happens without anyone asking** | A Sprite automation wakes it every Sunday to file each child's report in Box. |
| **Safe updates** | A checkpoint before an update can be restored if something breaks. |

## Privacy

- Trill asks only for a first name or a nickname.
- Recordings of clear words are never saved. Only the score is.
- A flagged recording is deleted a minute after the therapist marks it as heard, or after 30 days. In the demo it is deleted after an hour.
- Expired recordings are never served, even if the Sprite was asleep when they expired.
- Deepgram receives each clip to turn it into text, and the lines that Trill reads aloud, which never include a name. Box receives reports, and never recordings.
- No child's voice is used in the demo or in our materials.

> [!NOTE]
> The Box connector cannot delete files. When a child is removed from Trill, reports that are already in Box stay there until the practice deletes them.

## Get started

You need a [Fly.io](https://fly.io) account, the [fly CLI](https://fly.io/docs/flyctl/install/), a [Deepgram](https://deepgram.com) API key and a [Box](https://www.box.com) account. Box is needed only for filing reports.

**1. Create a Sprite.**

```bash
fly sprites create my-trill --label trill-app
```

**2. Add the connectors.** In the Fly dashboard, open **Sprites**, then **Connectors**, and add Deepgram and Box. Limit both to Sprites with the label `trill-app`. Trill finds them by itself.

> [!IMPORTANT]
> The Box connector can read and write to the whole Box account, so use one that holds nothing private.

**3. Install Trill.** Open a console with `fly sprites console -s my-trill`, then run:

```bash
git clone https://github.com/Dominion116/trill.git && cd trill
npm ci
npm run build
npm run add-practice   # asks for a practice name and a passcode
npm run make-speech    # makes Trill's voice for the built-in words, so nobody waits
```

**4. Start the service** and schedule the weekly reports from the same console:

```bash
NODE="$(node -p process.execPath)"
sprite-env services create http --http-port 8080 --dir "$PWD" --restart always -- "$NODE" server/main.ts
sprite-env automation create weekly-reports --cron "0 18 * * SUN" --exec --after sleep_if_woken \
  -- /bin/sh -lc "cd $PWD && $NODE server/file-reports.ts"
curl localhost:8080/api/health
```

The last command should answer `{"ok":true,"deepgram":true,"box":true}`.

**5. Open it to families.** The Sprite is private until you run this on your own computer:

```bash
fly sprites config update my-trill --url-auth public
```

> [!WARNING]
> Checkpoints copy the whole disk, including recordings that Trill later deletes. Delete a checkpoint as soon as you know the update works.

### Work on your own computer

You need Node.js 24 or later. Run the server and the development site in two terminals:

```bash
npm start      # the server, on port 8080
npm run dev    # the site, which reloads as you edit
```

The sample practice works without connectors, but scoring and filing do not, and your browser's own voice reads aloud. Run `npm test` for the server tests, which use stand-ins for Deepgram and Box.

### Settings

| Variable | What it does |
|---|---|
| `PORT` | The port to listen on. The default is 8080. |
| `TRILL_DATA` | The folder for the database and clips. The default is `data`. |
| `TRILL_CHECK` | Set it to `1` to turn on `/check`, where an adult can measure the scoring with their own voice. |

## Find your way around

| Path | What is there |
|---|---|
| `server/scoring.ts` | How a transcript becomes a score |
| `server/connectors.ts`, `server/box.ts` | Calls to Deepgram and Box through the gateway |
| `server/db.ts` | Storage, and the rules for deleting recordings |
| `server/filing.ts`, `server/report.ts` | The weekly reports |
| `cloudflare/_worker.js` | The second address, which passes requests to the Sprite |
| `src/practice/words.ts` | The word pairs and the tip for each sound |
| `src/pages/` | The screens for children, parents and therapists |

## Limits

- Trill supports practice. It does not diagnose, and it does not replace a therapist.
- It can mishear a word, which is why the therapist can play every flagged try.
- The word pairs and tips have not yet been reviewed by a speech and language therapist.
- It works in English only, and the lists for sounds in the middle and at the end of words are still short.

## Credits

The pictures are from Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), and the typeface is [Onest](https://github.com/googlefonts/onest). Both are free to use, and their licences are in `public/art` and `server/fonts`.
