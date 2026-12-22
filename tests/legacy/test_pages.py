from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for w,h,t in [(1440,900,"d"),(390,800,"m"),(320,700,"s")]:
        pg=b.new_page(viewport={"width":w,"height":h});errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
        pg.goto("http://localhost:8802/test_pages.html");pg.wait_for_timeout(500)
        def ov(tag):
            o=pg.evaluate("[...document.querySelectorAll('.pg.on')].map(e=>e.scrollWidth-e.clientWidth)")
            print(t,tag,"overflow",o,errs)
        pg.evaluate("KKPages.open('works')");pg.wait_for_timeout(1900);pg.screenshot(path=f"tp_{t}_works.png");ov("works")
        if t=="d":
            pg.hover(".wrow[data-i='0']");pg.wait_for_timeout(500);pg.screenshot(path="tp_d_hover.png")
        pg.click(".wrow[data-i='3']");pg.wait_for_timeout(2400);pg.screenshot(path=f"tp_{t}_detail.png");ov("detail");print(pg.evaluate("location.hash"))
        pg.keyboard.press("ArrowRight");pg.wait_for_timeout(1200);print("after arrow",pg.evaluate("location.hash"))
        pg.keyboard.press("Escape");pg.wait_for_timeout(900);print("esc->",pg.evaluate("location.hash"),pg.evaluate("KKPages.current()"))
        pg.keyboard.press("Escape");pg.wait_for_timeout(900);print("esc->",repr(pg.evaluate("location.hash")),pg.evaluate("KKPages.current()"))
        pg.evaluate("KKPages.open('about')");pg.wait_for_timeout(1900);pg.screenshot(path=f"tp_{t}_about.png",full_page=False);ov("about")
        pg.evaluate("document.querySelector('.pg.on').scrollTo(0,1400)");pg.wait_for_timeout(500);pg.screenshot(path=f"tp_{t}_about2.png")
        pg.evaluate("KKPages.open('contact')");pg.wait_for_timeout(1900);pg.screenshot(path=f"tp_{t}_contact.png");ov("contact")
        pg.click("[data-copy]");pg.wait_for_timeout(300)
        pg.goto("http://localhost:8802/test_pages.html#works/10");pg.wait_for_timeout(2000);print("deeplink",pg.evaluate("[KKPages.current(),location.hash]"))
        pg.close()
    b.close()
