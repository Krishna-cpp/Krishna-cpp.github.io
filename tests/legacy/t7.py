import sys
from playwright.sync_api import sync_playwright
ARGS=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
    for w,h,tag in [(1440,900,"d"),(390,800,"m"),(320,700,"s")]:
        pg=b.new_page(viewport={"width":w,"height":h});errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
        pg.goto("http://localhost:8792/../pf7/index.html") if False else pg.goto("http://localhost:8803/index.html")
        pg.wait_for_function("document.body.classList.contains(\"ready\")",timeout=60000);pg.wait_for_timeout(2500);pg.screenshot(path=f"s7_{tag}_home.png")
        # drag planet
        pg.mouse.move(w/2,h*.85);pg.mouse.down();pg.mouse.move(w/2-250,h*.85,steps=10);pg.mouse.up();pg.wait_for_timeout(1500);pg.screenshot(path=f"s7_{tag}_drag.png")
        pg.click("#mmtg");pg.wait_for_timeout(900);pg.screenshot(path=f"s7_{tag}_menu.png")
        pg.click("[data-go=works]");pg.wait_for_timeout(1600);pg.screenshot(path=f"s7_{tag}_works.png")
        pg.keyboard.press("Escape");pg.wait_for_timeout(900)
        pg.click("#labbtn");pg.wait_for_timeout(600);pg.screenshot(path=f"s7_{tag}_lab.png")
        print(tag,"overflow",pg.evaluate("document.documentElement.scrollWidth-innerWidth"),errs)
        pg.close()
    b.close()
