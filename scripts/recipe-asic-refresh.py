"""Run against the isolated Volt Dominion browser fixture, never a live campaign."""
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

url = os.environ.get("ASIC_FIXTURE_URL", "http://127.0.0.1:39147")
assert urlsplit(url).hostname in ("127.0.0.1", "localhost"), "Fixture must be local"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"), args=["--no-sandbox"])
    for width in (1440, 1024):
        page = browser.new_page(viewport={"width": width, "height": 900})
        actions = []
        page.on("request", lambda r: actions.append(r.post_data_json) if r.url.endswith("/api/play") and r.method == "POST" else None)
        page.goto(url + "/#poste-mining/market")
        first = page.locator('[data-a="mine-stock-open"]:enabled').first
        expect(first).to_be_visible(timeout=12000)
        page.evaluate("""() => {
            window.advanceDisplay = () => {
                const x = structuredClone(snapshot);
                x.game.t += 12;
                show(x, false);
            };
        }""")
        first.scroll_into_view_if_needed()
        box = first.bounding_box()
        page.evaluate("""() => {window.held = document.querySelector('[data-a="mine-stock-open"]:enabled'); window.stock = held.dataset.k;}""")
        page.mouse.move(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
        page.mouse.down()
        page.evaluate("advanceDisplay()")
        assert page.evaluate("held.isConnected"), "Rafraîchissement : le bouton Arrivages a disparu pendant le clic"
        page.mouse.up()
        expect(page.get_by_text("Quitter l’offre et revenir au tarif usine")).to_be_visible()
        assert page.evaluate("mineStockPick === stock"), "Un autre arrivage a été ouvert"
        page.get_by_text("Retour au marché", exact=True).click()

        disclosure = page.locator(".mine-hardware-bench summary")
        disclosure.focus()
        page.keyboard.down("Space")
        page.evaluate("advanceDisplay()")
        page.keyboard.up("Space")
        expect(page.locator(".mine-hardware-bench")).to_have_attribute("open", "")
        page.evaluate("advanceDisplay()")
        expect(page.locator(".mine-hardware-bench")).to_have_attribute("open", "")
        expect(disclosure).to_be_focused()

        # Market content must still update after the keyboard gesture.
        counter = page.locator(".mm-rotation header b")
        before = counter.inner_text()
        page.evaluate("advanceDisplay()")
        expect(counter).not_to_have_text(before)

        # A cancelled press must not freeze subsequent reads.
        page.locator('[data-mine-market-jump="stock"]').dispatch_event("pointerdown", {"pointerId": 19, "button": 0, "isPrimary": True})
        page.locator('[data-mine-market-jump="stock"]').dispatch_event("pointercancel", {"pointerId": 19})
        before = counter.inner_text()
        page.evaluate("advanceDisplay()")
        expect(counter).not_to_have_text(before)
        assert not [a for a in actions if a and a.get("op") in ("action", "gpuConfirm", "speed")], actions
        page.close()
        print(f"PASS Chromium {width}px : Arrivages, retour marché, Espace, focus, annulation et zéro ordre")
    browser.close()
