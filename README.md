# Clearhaven

A kingdom-building game about how vaping takes hold, for pupils aged 11 to 16. Built for the Beat Modules x CompSoc hackathon, **Challenge 01: Vaping (Josh, 14)**.

You rule Clearhaven, a small walled town. You build farms, houses and a market, and collect coins. Then Velvet, the envoy of a company called VYBE, arrives. VYBE has seen your kingdom growing and wants to "invest" by giving your people Flavoured Air. Before you decide, the game stops to show what Flavoured Air really is: a vape. From then on, the game is about noticing what it does to your people, and taking your kingdom back.

The game assumes pupils may not know what a vape is, and teaches it.

## Run it

```bash
npm install
npm run dev      # http://localhost:5174 (also on your local network, for iPads)
npm test         # game rules: dependence model, raids, both modes
npm run build    # static site in dist/
```

It runs in any modern browser on laptops and iPads, with touch, mouse or keyboard. No accounts, and nothing is sent anywhere.

## The skills, and how the game makes you use them

Knowing vaping is harmful doesn't change what Josh does. Josh liked the flavours and the feeling, now buys his own, gets irritated when he runs out, reaches for it without thinking, and doesn't think he's addicted. The game makes the player go through the same pattern, so they practise recognising it.

| Brief skill | What the player does |
|---|---|
| **What a vape is** (foundation) | Before deciding on VYBE's offer, pupils explore an illustrated vape by tapping its 4 parts: mouthpiece, tank (what's in the liquid), heater coil and battery. They then see 4 facts: nicotine is addictive, flavours make it look harmless, it's less harmful than smoking but not harmless, and selling to under-18s is illegal. "In real life" notes throughout link the kingdom to the real world. |
| **How nicotine dependence develops** | If your people take VYBE's clouds, the kingdom runs on a model of dependence: a buzz, then tolerance (each cloud does less and "normal" sinks), cravings when it runs out, a price that rises, and finally a standing order that switches itself on. Your coins and your people's mood depend on spotting this and acting. Your steward keeps saying "we're fine". |
| **Effects of vaping on the body** | Citizens start working slower, and Bram says it's "probably the weather". Patients come to the Healer's House, or you can send people you notice coughing there. They look fine until you X-ray them: a scan beam reveals the skeleton and organs, and the sore ones glow. You tap organs to zoom in and learn each body system (lungs, mouth and throat, heart, brain, liver), and find the cause of each symptom. Wrong guesses get a hint, and you try again. Then you follow one cloud into the lungs, the blood and the brain. The brain grows extra receptors as tolerance builds, so the same cloud lights up less. |
| **Assessing risk with unreliable information** | Before deciding on VYBE's offer you can only send 2 scouts to 4 sources (VYBE's label, a tester, your own scouts, the small print). You judge whether to trust each one before you're told. |
| **Challenging what feels normal** | VYBE says every kingdom has one. Players guess first, then see the real figure: 8 in 10 never have. This mirrors real UK data (ASH 2026). |

Choosing how to help a patient practises supportive, non-shaming responses. Giving them a cloud or telling them off is explained kindly as a common mistake.

### How pupils use it in real life

The 5 signs in the Chronicle (the buzz, tolerance, cravings, paying, losing control) are written as things you can notice in yourself or a friend. The end screen tells pupils where to get help: a trusted adult, a school nurse, a GP or pharmacist, or FRANK.

### Measuring improvement (no personal data)

The Chronicle at the end shows:
- the day each sign appeared and the day the player acted
- which sources they checked and whether they judged them right
- their "what's normal" guess against reality
- how many symptoms they traced to the right organ first time
- how many patients they helped

The player's best "acted on day N" is kept on the device so they can try to beat it. A teacher can compare a first and second play-through. Nothing leaves the browser.

## What keeps it playable

These games are often criticised for long timers, endless grind, battles that play themselves and towns that feel empty. Clearhaven avoids each one:
- Building is instant.
- One season tells a whole story in about 8 minutes.
- You can tap peddlers to fire arrows at night.
- You can tap any citizen to hear how they're doing. Their lines change as they get hooked ("Mango Ice hits different!", then "Doesn't feel like it used to", then "Leave me alone, I'm fine"), and you can send them to the healer.
- A shop has buildings, power-ups and a Healer's shelf of real craving supports (something to chew, keeping busy, talking to someone).
- Optional auto-collect.

## Two modes

- **One season (about 8 minutes):** the lesson. Build, decide on the offer, live with the result, take your kingdom back, then read the Chronicle.
- **My kingdom (long):** your kingdom is saved on the device. Each new season VYBE comes back with a different trick: a free gift, "nicotine-free" clouds (in real tests, 1 in 8 contained nicotine), then a paid bard who says everyone does it.

In both modes you can move your wooden walls outwards to claim more land.

## Accessibility

- Minimal reading, with icons and pictures of buildings throughout.
- A read-aloud button on every text, using the browser's speech.
- Large tap targets.
- Pause and 2x speed, with no timers that punish.
- Works with keyboard (WASD, Q/E, +/-, Space), touch and mouse.
- Respects reduced-motion settings.

## Technical approach

- **React + Vite + TypeScript**, with **three.js** for the 3D world and the body view.
- **Game rules are pure TypeScript** in `src/game`, with no rendering, so they're unit tested (`npm test`):
  - `dependence.ts`: the dependence model, as small explained functions
  - `game.ts`: state and actions
  - `raid.ts`: night raids
  - `clinic.ts`: patients and diagnosis
  - `quests.ts`
  - `content.ts`: every word in the game, in one file, so Beat Modules can review or change it without touching code
- **The 3D scene** (`src/scene`) only reads the game state each frame:
  - `World.ts`: the town, camera and picking
  - `buildings.ts`: buildings made from kit pieces plus procedural cottages, tents and wheat
  - `BodyView.ts`: the see-through body
  - `thumbs.ts`: building pictures for the UI, rendered from the real models
- **The UI** (`src/ui`) is React. Floating world labels are real buttons positioned each frame, so they work with keyboard and screen readers.
- **Sound** is synthesised with Web Audio, so there are no audio files.

## Facts and sources

Every health claim is in `src/game/content.ts` and `src/game/clinic.ts`, written to match UK sources: NHS, ASH, National Trading Standards, the British Heart Foundation, RCPCH, the Chief Medical Officer for England and NCSCT. The game avoids scare tactics and shaming, as the brief and the guidance ask.

## Credits

- 3D models: [Kenney](https://kenney.nl) Castle Kit, Fantasy Town Kit, Nature Kit and Tower Defense Kit (CC0).
- Fonts: Lilita One and Nunito (Google Fonts, OFL).

## Team and AI use

- **Team:** _(add each member and what they did)_
- **AI tools:** _(describe how AI coding tools were used)_

## For demos

- **Shift+T** finishes the tutorial at once.
- **]** jumps ahead 6 game hours, saying yes to restocks.

These let a presenter show each part of the story in a few minutes.
