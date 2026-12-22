from playwright.sync_api import sync_playwright
ARGS=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
    for w,h,tag in [(1440,900,"d"),(390,800,"m")]:
        pg=b.new_page(viewport={"width":w,"height":h});errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
        pg.goto("http://localhost:8803/index.html");pg.wait_for_function("document.body.classList.contains('ready')",timeout=60000);pg.wait_for_timeout(2500)
        pg.screenshot(path=f"u_{tag}_home.png")
        for hsh in ["works/1","about","contact"]:
            pg.evaluate(f"location.hash='{hsh}'");pg.wait_for_timeout(1800);pg.screenshot(path=f"u_{tag}_{hsh.replace('/','')}.png")
            pg.keyboard.press("Escape");pg.keyboard.press("Escape");pg.wait_for_timeout(900)
        # terminal & games
        pg.click("#labbtn");pg.click("[data-t=play]");pg.wait_for_timeout(500)
        for g in ["snake","2048","mines","desc"]:
            pg.click(f'[data-g="{g}"]');pg.wait_for_timeout(300)
        pg.click("[data-t=term]");pg.fill("#tin","cat lora");pg.keyboard.press("Enter");pg.wait_for_timeout(300)
        print(tag,"overflow",pg.evaluate("document.documentElement.scrollWidth-innerWidth"),errs)
        pg.close()
    b.close()
