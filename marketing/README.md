# Marketing videos

Short vertical videos (TikTok, Reels, Shorts) made with no human work: a recording of the real
site in phone shape, a free AI voice (Kokoro, runs locally) and captions.

## Make one

1. Write a script file in `videos/` (copy `01-cash-to-close.json`). Each beat has:
   - `say`: what the voice says (write numbers as words).
   - `captions`: the on-screen text, in short chunks (digits are shown in gold).
   - `do`: what happens on screen: `scroll`, `select`, `type`, `tap`, `highlight`, `wait`, and
     `expect` (stops the build if the page no longer shows the number the script says).
   - The last beat has `"endcard": true`.
2. Build the site (`npm run build`), then run `python3 marketing/make_video.py marketing/videos/<name>.json`.
   The video lands in `marketing/out/` (not saved to git).

Setup on a fresh machine: `pip install --break-system-packages kokoro-onnx soundfile playwright pillow`
and `python3 -m playwright install chromium`. The voice model downloads from GitHub on first run.
The heading font (Fraunces) is optional for the end card; install it into `~/.fonts`.

## Rules for every video

- Numbers come from the site itself, run with today's `data/rates.json`, and every number in the
  script has an `expect` check. Say the state, price and rate on screen (`note`).
- Estimates only: never "you'll pay", never a recommendation, never a "fair price". No neighborhood
  or demographic claims (fair housing). No real listing photos, no real people's details, no Zillow pages.
- Free calculators and guide topics first; portal features once accounts and payments are live.
- Nothing is posted without Zach's approval until he says otherwise. Label AI voice as AI-generated
  where the platform asks.

Topics used: see `videos/`. Ideas: pre-approval isn't your budget; PMI and when it ends; FHA vs
conventional on the same house; seller credit limits; what 0.25% on the rate costs; selling costs
when you move up; transfer tax by state; property tax jump after a sale; days on market and price cuts.
