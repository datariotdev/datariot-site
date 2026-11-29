# Editorial clip template

Renders a 1080×1920 Datariot editorial clip on one flat colour, `#08090D`. The full-screen
player uses the same colour (`PLAYER_BACKGROUND` in `src/components/VideoPlayer/playerTheme.ts`),
so the edge of the video disappears and the whole phone reads as one surface.

```
[cube] DATARIOT | ENGINEERING     brand mark + Syncopate wordmark, category in Space Grotesk
A 3D-Printed Rocket Engine        title in Outfit SemiBold, up to three lines
Fires
╭──────────────────────────╮
│         footage          │      rounded card, centred on screen
╰──────────────────────────╯
FOOTAGE  NASA Marshall Space …    credit under the card, clear of the app's like/comment controls
```

## Use

```bash
python3 scripts/editorial-template/render.py \
  --footage engine.mp4 \
  --title "A 3D-Printed Rocket Engine Fires" \
  --category Engineering \
  --credit "NASA Marshall Space Flight Center" \
  --out rocket-engine.mp4
```

- `--still preview.png --at 2` writes one frame instead of (or as well as) the video.
- `--crop W:H:X:Y` cuts the footage out of a clip that already has the old navy card baked in,
  so it can be re-rendered without the original source file.

Requires `ffmpeg`/`ffprobe` and Pillow. The fonts in `fonts/` are the app's own
(Syncopate, Outfit, Space Grotesk, all SIL Open Font License); the mark is `assets/logo.png`.
