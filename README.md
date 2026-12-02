# OOM — Dag 1: Padda Been!

**Live:** https://oom.qrclub.co.za

A free retro (GBA-era) belt-scroll brawler, released as a KHC drop. December prices have come alive and Oom has had enough.

**Dag 1: Padda Been!** is a belt-scroll brawler on the main road to the Kafee, with The Till as the boss.
**Dag Twee: Diepe Waters!** is an auto-scrolling swim at the beach (tap to frog-kick up, let go to sink) through the Shallows, the Shark Nets and a sunken DECEMBER+ wreck, with THE LOAN SHARK as the boss. It unlocks when you clear Dag 1. (An earlier tower-climber Dag 2 is shelved in `src/tower.js`.)
**Dag Drie: Die N2!** is a top-down drive: Oom's bakkie tows a swinging caravan through holiday traffic (keep left!), Stop/Go roadworks and a two-lane coastal pass, watching the petrol at R28 a litre, then gets past THE ROBOT, a giant traffic light firing red, amber and green lane beams. It unlocks when you clear Dag Twee.

## Play it locally

```bash
python3 dev-server.py
```

Then open http://localhost:5198. The site is plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Controls

One layout everywhere, like a 4-button controller: a D-pad (or the phone joystick) plus **A B C D**, Start and Select. Keyboard and controller buttons can be remapped in **Settings → Controls** (saved on the device).

| | Keyboard (default) | Controller (default) | Phone |
|---|---|---|---|
| D-pad | WASD or arrows | D-pad / left stick | Joystick |
| A | J | button 0 (bottom) | A |
| B | K | button 1 (right) | B |
| C | U | button 2 (left) | C |
| D | I | button 3 (top) | D |
| Start (pause) | Enter / Esc | Start | II |
| Settings | the gear | Select | the gear |

| | Dag 1 | Dag 2 | Dag 3 |
|---|---|---|---|
| A | Punch | Swim | Gas |
| B | Kick | Dive | Brake |
| C | Jump (B in the air: Padda Sprong) | Swim | Hooter |
| D | Power up, then special | Power up, then depth charge | Power up, then clear the road |

Phones play in landscape only. Vetkoeks are eaten automatically when Oom gets hurt.

## How it plays

- Smash December prices: price tags, the wonky trolley, the till slip and the parking meter. Each one drops loot.
- Loot fills the **LEKKER** meter. When it's full, "K@K LEKKER!" flashes on screen. Press D to power up for 10 seconds (faster, stronger, tougher). Press D again for **one** Bonus Bomb (a 13th cheque energy ball). At full health Oom pockets up to 3 vetkoeks and eats one by himself when he's hurt.
- The boss, **The Till**, alternates between cash-drawer punches up close and a barcode laser from across the screen.

## Files

- `index.html`, `style.css`: the page, the scaling and the phone controls
- `src/main.js`: the game loop
- `src/game.js`: Dag 1 gameplay, story scenes, HUD, chapter flow
- `src/swim.js`: Dag Twee, the swim
- `src/drive.js`: Dag Drie, the drive
- `src/tower.js`: shelved tower climber (not loaded)
- `src/art.js`: all pixel art, drawn in code (placeholder art)
- `src/audio.js`: synthesised sound effects and the music loop (placeholder music)
- `src/input.js`: keyboard, controller and touch
- `src/font.js`: the 3×5 pixel font

## Why I made it

I challenged myself to tell a story about December price frustrations in a way that feels local and relatable, using a medium I enjoy but had never made. It's one story, open to sequels, and each chapter uses a different kind of gameplay so I could teach myself different parts of game code. It's meant as a quick pit stop: free, ad-free, and finishable without taking much of your time.

Like my other web apps, it has a "Pay it forward" button in case anyone wants to help keep the lights on.

## Known gaps

- Art and music are placeholders, drawn and synthesised in code, until final versions replace them.
- An earlier tower-climber level is shelved in `src/tower.js` and not loaded.

## How it was built

Built by Kyle Ludwick with Claude Code (Anthropic's AI coding tool).

This is a public copy of a private working repository, made for my portfolio. Day-to-day work happens in the private repo.
