#!/usr/bin/env python3
"""Site sweep: opens every free page, every portal view and every house tab (sample buyer, all six steps),
on a phone (360 wide) and a computer (1280 wide), and reports problems:
script errors, sideways scrolling, NaN/undefined/null on screen, "1 days"-style wording, buttons with no name.
Run after `npm run build`:  python3 test/site_sweep.py   (screenshots go to /tmp/sweep/)"""
import json, re, sys, os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
SHOTS = Path("/tmp/sweep"); SHOTS.mkdir(exist_ok=True)
rates = (ROOT / "data" / "rates.json").read_text()
INIT = """(()=>{const RATES=%s;const f=window.fetch;window.fetch=(u,o)=>{u=String(u);
if(u.includes('api/rates'))return Promise.resolve(new Response(JSON.stringify(RATES),{headers:{'content-type':'application/json'}}));
if(u.includes('/api/'))return Promise.resolve(new Response('{}',{status:404}));return f(u,o)};})()""" % rates
BAD = re.compile(r"\bNaN\b|\bundefined\b|\[object|\bInfinity\b|\$-\d|\$NaN|\bnull\b")
GRAMMAR = re.compile(r"\b1 (days|months|years|houses|weeks|credits|steps|documents|questions|homes|sales|bets|times)\b")
CHECK = """() => {
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const out = { overflow: document.documentElement.scrollWidth - innerWidth, text: document.body.innerText,
    noname: [...document.querySelectorAll('button, a[href], [role=button]')].filter(vis).filter(e => !(e.textContent||'').trim() && !e.getAttribute('aria-label') && !e.getAttribute('title') && !e.querySelector('img[alt],svg[aria-label]')).map(e => e.outerHTML.slice(0, 90)).slice(0, 5),
    wide: [...document.querySelectorAll('body *')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('.tablewrap,.ctable,[style*=overflow],.navlinks,.sh-links,.tabs,.htabs,.scrollx'); }).map(e => e.tagName + '.' + (e.className||'').toString().slice(0, 40)).slice(0, 4) };
  return out; }"""

def run(width, height, label, problems):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": width, "height": height}, device_scale_factor=1, is_mobile=width < 500, has_touch=width < 500)
        c.route("**/fonts.g*/**", lambda r: r.abort())
        pg = c.new_page(); pg.add_init_script(INIT)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.on("console", lambda m: errs.append("console: " + m.text[:200]) if m.type == "error" and "Failed to load resource" not in m.text else None)
        def check(name):
            pg.wait_for_timeout(450)
            r = pg.evaluate(CHECK)
            where = f"[{label}] {name}"
            for e in errs: problems.append(f"{where}: script error: {e}")
            errs.clear()
            if r["overflow"] > 2: problems.append(f"{where}: page scrolls sideways by {r['overflow']}px {r['wide']}")
            for m in set(BAD.findall(r["text"])): 
                i = r["text"].find(m); problems.append(f"{where}: shows '{m}' near: {r['text'][max(0,i-60):i+40]!r}")
            for m in set(GRAMMAR.findall(r["text"])):
                i = r["text"].find("1 " + m); problems.append(f"{where}: wording '1 {m}' near: {r['text'][max(0,i-50):i+30]!r}")
            for n in r["noname"]: problems.append(f"{where}: button with no name: {n}")
            pg.screenshot(path=str(SHOTS / f"{label}_{name.replace('/', '-').replace(' ', '_')}.png"), full_page=False)
        base = (ROOT / "index.html").as_uri()
        routes = ['', 'tools', 'afford', 'payment', 'equity', 'trends', 'guide', 'explainers', 'glossary', 'pricing', 'privacy', 'terms', 'signin']
        for r in routes:
            pg.goto(base + "#/" + r); check("site/" + (r or "home"))
        # sample portal: every view and every house tab, at each of the six steps
        pg.goto(base + "#/"); pg.wait_for_timeout(300)
        pg.locator("[data-site=demo]").first.click(); pg.wait_for_timeout(600)
        if pg.locator("text=Skip tour").count(): pg.locator("text=Skip tour").first.click()
        views = ['home', 'settings', 'roadmap', 'topics', 'words', 'houses', 'compare', 'find', 'file', 'money', 'lenders', 'deadlines', 'team', 'docs', 'selling', 'firstyear', 'ask']
        tabs = ['summary', 'costs', 'docs', 'notes', 'offer', 'repairs', 'projects']
        stages = pg.evaluate("[...document.querySelectorAll('.demostage select option')].map(o=>o.value)")
        for st in stages or ['']:
            if st:
                pg.select_option(".demostage select", st); pg.wait_for_timeout(500)
            for v in views:
                pg.evaluate(f"go('{v}')"); check(f"sample{st}/{v}")
            hids = pg.evaluate("(window.KeydayDebug && KeydayDebug.S ? KeydayDebug.S.houses : []).map(h=>h.id)") or ['h1']
            for hid in hids:
                for t in tabs:
                    pg.evaluate(f"go('houses',{{house:'{hid}',tab:'{t}'}})"); check(f"sample{st}/house-{hid}/{t}")
        b.close()

if __name__ == "__main__":
    problems = []
    run(360, 740, "phone", problems)
    run(1280, 800, "computer", problems)
    seen = set(); uniq = [x for x in problems if not (x in seen or seen.add(x))]
    print(f"{len(uniq)} problems")
    for x in uniq: print(" -", x)
    sys.exit(1 if uniq else 0)
