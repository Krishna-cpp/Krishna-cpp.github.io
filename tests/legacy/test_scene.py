import sys
from playwright.sync_api import sync_playwright
args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=args)
    for w,h,tag in [(1440,900,"d"),(390,800,"m")]:
        pg=b.new_page(viewport={"width":w,"height":h});errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:m.type in("error","warning") and errs.append(m.text))
        pg.goto("http://localhost:8801/test_scene.html");pg.wait_for_timeout(2500)
        print(tag,"info",pg.evaluate("INFO"),"crown",pg.evaluate("KKWorld.getCrown()"))
        pg.screenshot(path=f"/tmp/sc_{tag}_0.png")
        for i in (3,7):
            pg.evaluate(f"KKWorld.rotateTo({i})");pg.wait_for_timeout(9000)
            print(tag,i,pg.evaluate("[FRONT,KKWorld.getPinScreen(FRONT)]"))
            pg.screenshot(path=f"/tmp/sc_{tag}_{i}.png")
        # drag + click test
        pg.mouse.move(w/2,h*.8);pg.mouse.down();pg.mouse.move(w/2+250,h*.8,steps=8);pg.mouse.up();pg.wait_for_timeout(800)
        print(tag,"after drag front",pg.evaluate("FRONT"))
        print(tag,"errs",errs[:5])
        pg.close()
    b.close()
