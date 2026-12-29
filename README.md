<div align="center">

<img src="./public/art/bird.webp" alt="" height="96" />

# Trill

**Speech practice at home, heard by your therapist.**

![Runs on Fly.io Sprites](https://img.shields.io/badge/Runs_on-Fly.io_Sprites-846b9c?style=flat-square)
![Node version](https://img.shields.io/badge/Node.js->=24-3c873a?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=flat-square&logo=typescript&logoColor=white)

[Open Trill](https://trill-busgz.sprites.app) • [Watch the video](https://youtu.be/M5f-QtiRy4I) • [Try it](#try-it-yourself) • [How it works](#how-it-works) • [Privacy](#privacy) • [For developers](#for-developers)

![A practice card shows a ring. Trill heard "wing", gives a tip and offers another try.](./docs/practice.png)

</div>

Some children find certain sounds hard to say. They want to say "ring", but it comes out as "wing".

A speech therapist can help, but only for a short time each week. The rest of the practice happens at home, and that is where it gets difficult. Parents can't always tell if a sound was right, and the therapist isn't there to hear it.

**Trill helps with the days in between.** It is a friendly bird that practises with the child:

1. **The child sees a picture and says the word.** Trill reads everything aloud, so children who can't read yet can still play.
2. **Trill listens.** If the word was clear, the child gets a star. If "ring" came out as "wing", Trill gives a small tip, such as "Growl like a lion", and lets them try again.
3. **The therapist hears what matters.** Only the tries that went wrong are saved for them, so they don't have to sit through every word. They also get a report each week.

Here is a session on a phone:

| 1. Type a nickname | 2. Say the word | 3. Get a tip if it slips | 4. See the stars |
|:---:|:---:|:---:|:---:|
| <img src="./docs/child-nickname.png" alt="Trill the bird asks the child for a nickname, and Pip is typed in." width="200" /> | <img src="./docs/child-star.png" alt="The child said fan clearly and got a star." width="200" /> | <img src="./docs/child-tip.png" alt="Trill heard wing for ring, gives a tip and offers one more try." width="200" /> | <img src="./docs/child-finish.png" alt="Pip finished ten words and got eight stars." width="200" /> |

Trill opens in the browser, so there is nothing to install. It is a practice helper. It doesn't diagnose, and it doesn't replace a therapist.

Trill was built for Fly.io Hack-mas 2026.

## Try it yourself

You need a microphone and about five minutes. There is no sample data, so everything you see comes from what you really say. Please use an adult's voice.

The home page asks who you are, so start there.

![The home page has three choices: I'm here to practise, I'm a parent and I'm a therapist.](./docs/home.png)

**With one device**

1. Open [Trill](https://trill-busgz.sprites.app) and choose **I'm here to practise**. Type a nickname and choose **Next**.
2. Choose **Let's go**, allow the microphone, say hello and choose **Start**.
3. Say each word on its card. When you see the ring, say "wing" on purpose. Trill notices and gives you a tip.
4. Finish the ten words to see your stars, then choose **I'm a therapist**. Your nickname is there, and you can play back the words that went wrong.
5. Open your nickname and choose **File it in Box**. Trill asks for a practice name and a passcode, then saves the report.
6. Go back to the home page and choose **I'm a parent** to see what a parent sees.

**With a laptop and a phone**

1. On the laptop, choose **I'm a therapist** and create a practice. It starts empty.
2. Choose **Add your first child**, type a nickname and pick a sound.
3. Scan the code with your phone to open the **Child's practice link**. Say a few words, and the ones that go wrong show up on the laptop within about 15 seconds.
4. Open the **Parent's link** to see the parent's page.

If you don't save your practice, Trill deletes it and its recordings a day after you last use it.

There is a second address, [trillspeech.pages.dev](https://trillspeech.pages.dev), in case the first one doesn't open for you. Both show the same app.

## Who sees what

| | Child | Parent | Therapist |
|---|---|---|---|
| **To start** | Type a nickname, or open a link | Open a link, or use the device the child used | Create a practice with a name and a passcode |
| **Can** | Say words and earn stars | See the days, the clear words and a tip | Choose words, hear the tries that went wrong and file reports |
| **Can't** | See other children | Play recordings or read the therapist's notes | See another therapist's children |

**The therapist's board** lists every child, with the tries that went wrong ready to play.

![The therapist's board lists each child, with the tries that need hearing.](./docs/board.png)

**The weekly report** shows how each day went. Trill files it in Box every Sunday, and the therapist can file it at any time.

![Pip's weekly report shows that eight of ten words were clear on Tuesday, and that it was filed in Box.](./docs/report.png)

**The parent's page** shows the week in a few words, with ways to help at home.

![The parent's page shows that Pip practised on one day, and that eight of ten words were clear.](./docs/parent.png)

## How it works

Tools that turn speech into text like to be helpful. If a child says something close to "ring", they often write down "ring". That hides the very mistake a therapist needs to hear.

Trill gets around this with pairs of words that sound almost the same. Speech therapists call them **minimal pairs**, and they already use them. When the usual mistake happens, it makes a different real word, so it shows up:

| The card says | The child says | So Trill knows |
|---|---|---|
| key | tea | The k came out as t. |
| ring | wing | The r came out as w. |
| ship | sip | The sh came out as s. |

When Trill isn't sure what it heard, it says so and asks the child to try again. It can still be wrong sometimes, which is why the therapist can play every try that was marked.

## Made for children who can't read yet

Trill is for children aged 4 to 10, and many of them are still learning to read.

- **Trill talks.** It says the instructions, every word, the tips and the praise in a natural voice.
- **The words are easy.** Sentences are short, with one idea each. An automatic test checks this every time the code changes.
- **The tips use things children know.** For the r sound, Trill says "Pull your tongue back. Growl like a lion."
- **Nobody fails.** A child with no stars still hears "Well done! You tried so hard."
- **Grown-ups have their own notes.** These start with "For grown-ups". If something breaks, the screen asks the child to fetch one.

## Privacy

This matters a lot when children are involved, so Trill keeps as little as it can.

- It asks only for a nickname.
- Recordings of clear words are never saved.
- The others are deleted a minute after the therapist has heard them, or after 30 days at most.
- The company that turns speech into text, Deepgram, may not use the recordings for training.
- Reports show a nickname, scores and the therapist's note. They never include a recording.
- We never use a child's voice in our videos or tests.

> [!NOTE]
> Trill can't delete files from Box. If a child is removed from Trill, any reports already in Box stay there until the owner of the Box account deletes them.

## What we still need to do

- A speech therapist hasn't reviewed the word pairs and tips yet. That is the next step.
- Trill works in English only, and the lists for sounds in the middle and at the end of words are still short.
- A lost passcode can't be recovered.

## For developers

The rest of this page is about how Trill is built and how to run your own copy.

Trill is one Node.js server and a React app, and both live on a single Fly.io Sprite. A Sprite is a small computer in the cloud that sleeps when nobody needs it.

```mermaid
flowchart LR
  child([Child's phone]) -- short recording --> trill
  subgraph sprite [One Fly.io Sprite]
    trill[Trill server] --- db[(Scores and recordings)]
  end
  trill -- speech to text, spoken lines --> deepgram[Deepgram connector]
  trill -- weekly PDF reports --> box[Box connector]
  therapist([Therapist's board]) --> trill
```

### Why it runs on a Sprite

| What Trill needs | How the Sprite helps |
|---|---|
| **One safe place for the data** | The scores are in one SQLite file, and the recordings are in one folder on the Sprite's own disk. |
| **No keys to leak** | Trill reaches Deepgram and Box through [connectors](https://fly.io/sprites). They add the passwords on the way out, so the Sprite never holds an API key. |
| **A low cost** | Children practise for a few minutes a day. The Sprite sleeps the rest of the time, and wakes when somebody opens a link. |
| **Work that happens by itself** | The Sprite wakes up every Sunday and files each child's report in Box. |
| **Safe updates** | A checkpoint can bring everything back if an update breaks something. |

Timers stop while a Sprite sleeps, so Trill also checks the age of a recording each time somebody asks for it. An old one is never played, even if it hasn't been deleted yet.

### Run your own copy

You need a [Fly.io](https://fly.io) account, the [fly CLI](https://fly.io/docs/flyctl/install/), a [Deepgram](https://deepgram.com) API key and a [Box](https://www.box.com) account. Box is needed only for the reports.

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

**5. Open it to families.** Anyone who can open Trill can create a practice, and hourly limits protect your Deepgram and Box accounts. The Sprite is private until you run this on your own computer:

```bash
fly sprites config update my-trill --url-auth public
```

> [!WARNING]
> Checkpoints copy the whole disk, including recordings that Trill later deletes. Delete a checkpoint as soon as you know the update works.

#### Work on your own computer

You need Node.js 24 or later. Run the server and the development site in two terminals:

```bash
npm start      # the server, on port 8080
npm run dev    # the site, which reloads as you edit
```

Scoring and filing need the connectors. Without them, your browser's own voice reads aloud. Run `npm test` for the server tests, which use stand-ins for Deepgram and Box.

#### Settings

| Variable | What it does |
|---|---|
| `PORT` | The port to listen on. The default is 8080. |
| `TRILL_DATA` | The folder for the database and clips. The default is `data`. |
| `TRILL_CHECK` | Set it to `1` to turn on `/check`, where an adult can measure the scoring with their own voice. |

### Find your way around

| Path | What is there |
|---|---|
| `server/scoring.ts` | How a transcript becomes a score |
| `server/connectors.ts`, `server/box.ts` | Calls to Deepgram and Box through the gateway |
| `server/db.ts` | Storage, and the rules for deleting recordings |
| `server/filing.ts`, `server/report.ts` | The weekly reports |
| `cloudflare/_worker.js` | The second address, which passes requests to the Sprite |
| `src/practice/words.ts` | The word pairs and the tip for each sound |
| `src/pages/` | The screens for children, parents and therapists |
| `src/routes.ts` | Every address, and what search engines see |

## Credits

The pictures are from Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), and the typeface is [Onest](https://github.com/googlefonts/onest). Both are free to use, and their licences are in `public/art` and `server/fonts`.
