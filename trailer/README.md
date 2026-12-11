# Table for Trouble — trailer

`table-for-trouble-trailer.mp4`: 53.7 s, 1920×1080, 24 fps, H.264 + AAC.

An animated intro in the game's own art, then real gameplay captured frame by
frame, with a score from the game's own sound effects over "Starting Out Waltz
Vivace" by Kevin MacLeod. Made as code, with the `game-trailer` skill, so
it can be re-rendered after any change.

The video is not committed (it is 6 MB, and it rebuilds from source). This
folder holds the recipe. The music source is
`music-starting-out-waltz-vivace.mp3` (Kevin MacLeod, incompetech.com,
CC-BY 4.0); the trailer uses its 7–60.7 s passage — the waltz's opening theme —
normalised to −16 LUFS, with a 3 s fade-out over the end card so the music
lands the ending instead of cutting off with it. Attribution for the published
video:

> "Starting Out Waltz Vivace" Kevin MacLeod (incompetech.com).
> Licensed under Creative Commons: By Attribution 4.0 License.
> http://creativecommons.org/licenses/by/4.0/

## Rebuild it

Needs the repo's own dev dependencies (Playwright's Chromium), `ffmpeg`, and a
current build of the game (the intro imports the game's copy and portrait
modules from `build/`).

```sh
make build
cd .agents/skills/game-trailer
E=examples/table-for-trouble

# 1. The intro scenes, one frame folder each.
node scripts/render.mjs $E/title-card.html --out out
node scripts/render.mjs $E/ribbons.html    --out out
node scripts/render.mjs $E/hint.html       --out out
node scripts/render.mjs $E/end-card.html   --out out

# 2. The gameplay, recorded from the live game at an exact frame rate.
node scripts/record.mjs $E/take-trailer.mjs --name trailer-game --out out

# 3. The score, and the cut. Both read the same edit file, so sound and picture agree.
#    The score is the game's SFX over the waltz excerpt: trim the recording to the
#    picture's length, normalise, fade out over the last 3 s (the end card), and
#    mux (assemble takes --score).
ffmpeg -i music-starting-out-waltz-vivace.mp3 -af "atrim=start=7:end=60.708,asetpts=PTS-STARTPTS,loudnorm=I=-16:TP=-1.5:LRA=11:linear=true,afade=t=out:st=50.7:d=3" -ar 48000 -ac 1 out/score.wav
node scripts/score.mjs    --edit $E/edit.mjs --out out/score-synth.wav   # the synthesised fallback
node scripts/assemble.mjs $E/edit.mjs --dir out --score out/score.wav --out out/table-for-trouble-trailer.mp4
```

Then check the result by its numbers (you cannot watch it from a script):

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of default=nw=1 out/table-for-trouble-trailer.mp4
ffmpeg -i out/table-for-trouble-trailer.mp4 -af ebur128 -f null - 2>&1 | grep -A3 Summary   # about -16 LUFS
ffmpeg -i out/table-for-trouble-trailer.mp4 -vf "fps=1/3,scale=384:-2,tile=6x3" -frames:v 1 out/contact.jpg   # then look at it
```

## The cut

| At | Length | Scene | What the viewer sees |
| --- | --- | --- | --- |
| 0.00 | 3.0 s | title card | the name, the game's own subtitle, and the wax seal |
| 3.00 | 12.2 s | ribbons | three true relationships from the tutorial wedding draw themselves; "Every place card has connections." |
| 15.21 | 8.0 s | the hint | "Who should swap?" and the engine's real answer for that seating |
| 23.21 | 24.0 s | gameplay | the hint used in the game, the swap, the reception, the results, the Cypher |
| 47.21 | 6.5 s | end card | "Powered by Relate" |

Everything on screen is the game's own: its fonts, colour tokens, ribbon styles,
portraits, sound effects and copy. The intro's hint card quotes the answer the
engine gives (`bestSwap` on the tutorial's starting seating) through the game's
`HINT` copy functions, so it cannot drift from the product.

## Change it

- **Copy or timing in a scene:** edit the scene's `.html`; every frame is a pure
  function of time, so a re-render is deterministic.
- **The order or length of scenes:** edit `examples/table-for-trouble/edit.mjs`.
  It is the single description of the cut: `SCENES` (with each scene's
  transition in), `CUES` (one sound per moment) and `MUSIC`. Re-run steps 3.
- **The music:** the trailer's score is the MacLeod waltz excerpt (step 3's
  `ffmpeg` line), faded out over the last 3 s. For the synthesised waltz
  instead, use `out/score-synth.wav` from `score.mjs` as `--score`.
- **The gameplay:** edit `take-trailer.mjs`, a list of player-like steps
  (`click`, `wait`, `scroll`, `zoom`). Re-run step 2.

`table-for-trouble-trailer.json` is the assembler's report on the last build:
duration, dimensions, frame count, codecs, and that it decoded end to end.
