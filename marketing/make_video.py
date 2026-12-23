#!/usr/bin/env python3
"""Keystimate video maker: records the site in phone shape, adds an AI voice and captions.

Usage: python3 marketing/make_video.py marketing/videos/<name>.json [out.mp4]
Needs: playwright (chromium), ffmpeg, kokoro-onnx + soundfile, Pillow.
The voice model (~350 MB) downloads from GitHub on first run into ~/.cache/keystimate-voice.
Every beat can "expect" numbers on the page: if the site's math no longer matches the
script, the build stops instead of making a video with a wrong number.
"""
import json, os, sys, subprocess, shutil, math, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, CAP_H, SCR_H, FPS = 1080, 440, 1480, 30
VW = 390; DPR = W / VW; VH = round(SCR_H / DPR)
GREEN, GOLD, CREAM = (31, 106, 82), (233, 182, 77), (246, 244, 238)
PAD = 0.3  # seconds of quiet after each line

def font(name, size):
    for p in [f"/usr/share/fonts/opentype/inter/{name}.otf", str(Path.home() / ".fonts" / name)]:
        if os.path.exists(p): return ImageFont.truetype(p, size)
    return ImageFont.load_default()

# ---------- voice ----------
VOICE_DIR = Path.home() / ".cache" / "keystimate-voice"
VOICE_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
def voice():
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    for f in ["kokoro-v1.0.onnx", "voices-v1.0.bin"]:
        if not (VOICE_DIR / f).exists():
            print("Downloading voice model", f); urllib.request.urlretrieve(VOICE_URL + f, VOICE_DIR / f)
    from kokoro_onnx import Kokoro
    return Kokoro(str(VOICE_DIR / "kokoro-v1.0.onnx"), str(VOICE_DIR / "voices-v1.0.bin"))

# ---------- captions ----------
def wrap(draw, text, f, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def caption_png(text, note, path):
    im = Image.new("RGB", (W, CAP_H), GREEN); d = ImageDraw.Draw(im)
    size = 76
    while True:
        f = font("Inter-ExtraBold", size); lines = wrap(d, text, f, W - 120)
        if len(lines) <= 3 or size <= 52: break
        size -= 4
    lh = int(size * 1.18); top = 150 + (230 - lh * len(lines)) // 2
    for i, ln in enumerate(lines):
        x = (W - d.textlength(ln, font=f)) / 2; y = top + i * lh
        for w in ln.split(" "):
            gold = any(c.isdigit() for c in w) or w.startswith("$")
            d.text((x, y), w, font=f, fill=GOLD if gold else (255, 255, 255))
            x += d.textlength(w + " ", font=f)
    if note:
        fs = font("Inter-Medium", 26); x = (W - d.textlength(note, font=fs)) / 2
        d.text((x, CAP_H - 44), note, font=fs, fill=(205, 225, 215))
    im.save(path)

def endcard(spec, top_path, bot_path):
    im = Image.new("RGB", (W, CAP_H + SCR_H), GREEN); d = ImageDraw.Draw(im)
    def center(t, f, y, fill):
        d.text(((W - d.textlength(t, font=f)) / 2, y), t, font=f, fill=fill)
    fr = ImageFont.truetype(str(Path.home() / ".fonts" / "Fraunces.ttf"), 150)
    try: fr.set_variation_by_axes([144, 700, 0, 0])
    except Exception: pass
    center(spec.get("brand", "Keystimate"), fr, 640, (255, 255, 255))
    fi = font("Inter-SemiBold", 50)
    for i, ln in enumerate(wrap(d, spec.get("tagline", ""), fi, W - 200)):
        center(ln, fi, 860 + i * 66, (215, 232, 224))
    pill = spec.get("cta", "keystimate.app"); fp = font("Inter-ExtraBold", 64)
    tw = d.textlength(pill, font=fp); x0 = (W - tw) / 2 - 50
    d.rounded_rectangle([x0, 1130, x0 + tw + 100, 1250], radius=60, fill=GOLD)
    center(pill, fp, 1152, (25, 45, 38))
    sub = spec.get("cta_sub", "Free calculators. No sign-up needed.")
    center(sub, font("Inter-Medium", 40), 1290, (215, 232, 224))
    dev = spec.get("devices", "On your phone or computer")
    if dev: center(dev, font("Inter-SemiBold", 40), 1350, (233, 182, 77))
    if CAP_H == 0 and spec.get("note"):
        fn = font("Inter-Medium", 30)
        for i, ln in enumerate(wrap(d, spec["note"], fn, W - 160)):
            center(ln, fn, 1560 + i * 40, (190, 215, 204))
    if CAP_H: im.crop((0, 0, W, CAP_H)).save(top_path)
    im.crop((0, CAP_H, W, CAP_H + SCR_H)).save(bot_path, quality=92)

# ---------- recording ----------
INIT = """(()=>{const RATES=%s;const f=window.fetch;window.fetch=(u,o)=>{u=String(u);
if(u.includes('api/rates'))return Promise.resolve(new Response(JSON.stringify(RATES),{headers:{'content-type':'application/json'}}));
if((u.includes('/api/market')||u.includes('/api/areas'))&&window.kvApi)return window.kvApi(u).then(t=>{const j=JSON.parse(t);return new Response(JSON.stringify(j.body),{status:j.status,headers:{'content-type':'application/json'}})});
if(u.includes('/api/'))return Promise.resolve(new Response('{}',{status:404}));return f(u,o)};
addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=`html{scroll-behavior:auto!important}
.vhl{outline:5px solid #e9b64d!important;outline-offset:6px;border-radius:10px;box-shadow:0 0 0 14px rgba(233,182,77,.18)!important;transition:none}
#vtap{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%%;background:rgba(20,40,34,.35);border:3px solid rgba(255,255,255,.9);z-index:99999;pointer-events:none}`;document.head.appendChild(s)})})()"""

class Rec:
    def __init__(self, page, outdir):
        self.p, self.dir, self.frames, self.n = page, outdir, [], 0
    def snap(self, dur):
        path = self.dir / f"f{self.n:05d}.jpg"; self.n += 1
        self.p.screenshot(path=str(path), type="jpeg", quality=92)
        self.frames.append([path, dur]); return dur
    def loc(self, sel):
        # "card:Some text" picks the innermost visible .card that contains that text
        if sel.startswith("card:"): l = self.p.locator(f'.card:visible:has-text("{sel[5:]}")').last
        else: l = self.p.locator(sel).first
        l.wait_for(state="attached", timeout=8000); return l
    def scroll(self, sel, offset=-120, secs=0.7, px=None):
        if px is not None: target = self.p.evaluate(f"scrollY+({px})")
        else: target = self.loc(sel).evaluate(f"(e)=>e.getBoundingClientRect().top+scrollY+({offset})")
        start = self.p.evaluate("scrollY"); n = max(2, int(secs * FPS)); t = 0
        for i in range(1, n + 1):
            k = i / n; e = 0.5 - math.cos(math.pi * k) / 2
            self.p.evaluate(f"scrollTo(0,{start + (target - start) * e})"); t += self.snap(1 / FPS)
        return t
    def tap(self, sel):
        box = self.loc(sel).bounding_box()
        self.p.evaluate(f"(()=>{{let d=document.getElementById('vtap')||document.body.appendChild(Object.assign(document.createElement('div'),{{id:'vtap'}}));d.style.left='{box['x']+box['width']/2}px';d.style.top='{box['y']+box['height']/2}px';d.style.display='block'}})()")
        t = self.snap(0.25)
        return t
    def untap(self):
        self.p.evaluate("(()=>{const d=document.getElementById('vtap');if(d)d.style.display='none'})()")
    def run(self, a):
        do = a["do"]
        if do == "wait": return self.snap(a.get("s", 0.4))
        if do == "scroll": return self.scroll(a["sel"], a.get("offset", -120), a.get("secs", 0.7))
        if do == "scrollby": return self.scroll(None, secs=a.get("secs", 0.7), px=a["px"])
        if do == "goto":
            self.p.evaluate(f"location.hash='#/{a['route']}'"); self.p.wait_for_timeout(800)
            self.p.evaluate("scrollTo(0,0)"); return self.snap(a.get("s", 0.3))
        if do == "select":
            t = self.tap(a["sel"]); self.loc(a["sel"]).select_option(a["value"]); self.p.wait_for_timeout(250)
            self.untap(); return t + self.snap(0.3)
        if do == "type":
            t = self.tap(a["sel"]); l = self.loc(a["sel"]); l.click(); l.fill(""); self.untap()
            for ch in a["text"]:
                l.press_sequentially(ch); self.p.wait_for_timeout(30); t += self.snap(a.get("per", 0.08))
            self.p.wait_for_timeout(250); l.blur() if hasattr(l, "blur") else None
            return t + self.snap(0.2)
        if do == "tap":
            t = self.tap(a["sel"]); self.loc(a["sel"]).click(); self.p.wait_for_timeout(300); self.untap(); return t + self.snap(0.3)
        if do == "highlight":
            self.p.evaluate("document.querySelectorAll('.vhl').forEach(e=>e.classList.remove('vhl'))")
            if a.get("sel"): self.loc(a["sel"]).evaluate("e=>e.classList.add('vhl')")
            return self.snap(a.get("s", 0.1))
        if do == "expect":
            txt = self.loc(a["sel"]).inner_text()
            if a["text"] not in txt:
                sys.exit(f"STOP: expected '{a['text']}' in {a['sel']} but the page shows: {txt[:200]}")
            return 0
        sys.exit("Unknown action " + do)

def main():
    global CAP_H, SCR_H, VH
    spec_path = Path(sys.argv[1]); spec = json.loads(spec_path.read_text())
    # "full" (default): the site fills the whole screen, no caption bar. "band": green caption bar on top.
    if spec.get("layout", "full") == "full": CAP_H, SCR_H = 0, 1920
    VH = round(SCR_H / DPR)
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "marketing" / "out" / (spec_path.stem + ".mp4")
    work = Path("/tmp") / ("kv_" + spec_path.stem); shutil.rmtree(work, ignore_errors=True); work.mkdir(parents=True)
    out.parent.mkdir(parents=True, exist_ok=True)
    import soundfile as sf, numpy as np
    k = voice(); vname = spec.get("voice", "af_heart"); speed = spec.get("speed", 1.05)
    from playwright.sync_api import sync_playwright
    rates = (ROOT / "data" / "rates.json").read_text()
    beats_out = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=DPR, is_mobile=True, has_touch=True)
        ctx.route("**/fonts.googleapis.com/**", lambda r: r.abort()); ctx.route("**/fonts.gstatic.com/**", lambda r: r.abort())
        pg = ctx.new_page(); pg.add_init_script(INIT % rates)
        # the site's own trends functions, run locally on the saved public data
        api_path = lambda u: "/api/" + u.split("/api/", 1)[1]
        pg.expose_function("kvApi", lambda u: subprocess.run(["node", str(ROOT / "marketing" / "api_call.js"), api_path(u)], capture_output=True, text=True, cwd=str(ROOT)).stdout.strip() or '{"status":502,"body":{}}')
        pg.goto((ROOT / "index.html").as_uri() + "#/" + spec.get("route", "")); pg.wait_for_timeout(900)
        rec = Rec(pg, work)
        audio = []
        for i, beat in enumerate(spec["beats"]):
            if beat.get("endcard"):
                t = 0; nframes = None
            samples, sr = k.create(beat["say"], voice=vname, speed=speed, lang="en-us")
            dur = len(samples) / sr + PAD
            start_frames = len(rec.frames); t = 0
            if not beat.get("endcard"):
                for a in beat.get("do", []): t += rec.run(a)
                if len(rec.frames) == start_frames: t += rec.snap(0.1)
                if t < dur: rec.frames[-1][1] += dur - t; t = dur
            else:
                t = dur + 1.2
            total = t
            audio.append(np.concatenate([samples, np.zeros(int((total - len(samples) / sr) * sr), dtype=samples.dtype)]))
            beats_out.append((beat, total, start_frames))
        # final quiet hold on the end card
        b.close()
    sf.write(work / "voice.wav", np.concatenate(audio), sr)
    # caption track and screen track
    cap_list, scr_list, ci = [], [], 0
    endtop, endbot = work / "end_top.png", work / "end_bot.jpg"
    for bi, (beat, total, sf_i) in enumerate(beats_out):
        chunks = beat.get("captions", [beat["say"]]); wts = [max(1, len(c)) for c in chunks]
        for c, wgt in zip(chunks, wts):
            p = work / f"c{ci:03d}.png"; ci += 1
            if beat.get("endcard"): endcard(spec, p, endbot)
            elif CAP_H: caption_png(c, spec.get("note", ""), p)
            cap_list.append((p, total * wgt / sum(wts)))
            if beat.get("endcard"): break
        if beat.get("endcard"): scr_list.append((endbot, total))
        else:
            nxt = beats_out[bi + 1][2] if bi + 1 < len(beats_out) else len(rec.frames)
            scr_list += [(f, d) for f, d in rec.frames[sf_i:nxt]]
    def seq(items, name):
        # Frame-exact timing: one numbered link per output frame at FPS, so nothing drifts or gets cut.
        d = work / name; d.mkdir(); n = 0; t = 0.0
        for p, dur in items:
            t += dur; end = round(t * FPS)
            while n < end:
                (d / f"{n:06d}{Path(p).suffix}").symlink_to(p); n += 1
        return str(d / ("%06d" + Path(items[0][0]).suffix)), n
    scr_pat, n2 = seq(scr_list, "scrseq"); secs = n2 / FPS
    if CAP_H:
        cap_pat, n1 = seq(cap_list, "capseq"); secs = max(n1, n2) / FPS
        ins = ["-framerate", str(FPS), "-i", cap_pat, "-framerate", str(FPS), "-i", scr_pat, "-i", str(work / "voice.wav")]
        graph = f"[0:v]scale={W}:{CAP_H},setsar=1,tpad=stop_mode=clone:stop_duration=2[a];[1:v]scale={W}:{SCR_H},setsar=1,tpad=stop_mode=clone:stop_duration=2[b];[a][b]vstack,format=yuv420p[v]"
        amap = "2:a"
    else:
        ins = ["-framerate", str(FPS), "-i", scr_pat, "-i", str(work / "voice.wav")]
        graph = f"[0:v]scale={W}:{SCR_H},setsar=1,tpad=stop_mode=clone:stop_duration=2,format=yuv420p[v]"
        amap = "1:a"
    cmd = ["ffmpeg", "-y", "-loglevel", "error"] + ins + ["-filter_complex", graph,
           "-map", "[v]", "-map", amap, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,apad", "-t", f"{secs:.3f}",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k",
           "-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True)
    print("Made", out, subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)], capture_output=True, text=True).stdout.strip(), "seconds")

if __name__ == "__main__":
    main()
