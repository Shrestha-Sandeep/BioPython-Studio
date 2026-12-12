"""Arcade mode and Exopher practice through the real browser Python worker."""
from playwright.sync_api import expect, sync_playwright
from ui_first_2_browser import serve


def check_arcade():
    server, url = serve()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            requests = []
            page.on("request", lambda request: requests.append(request.url))
            page.goto(url)
            expect(page.locator("#course-arcade")).to_be_visible(timeout=20000)
            expect(page.locator("#course-arcade-action")).to_have_text("Run & check")
            expect(page.locator("#course-arcade-title")).to_have_text("Label a specimen")
            assert page.locator(".CodeMirror").evaluate("el => el.CodeMirror.getValue().trim()") == ""
            page.evaluate("document.querySelector('.CodeMirror').CodeMirror.focus()")
            page.evaluate("""() => {
                Object.defineProperty(visualViewport, 'height', {
                    configurable: true, value: document.documentElement.clientHeight - 300
                });
                visualViewport.dispatchEvent(new Event('resize'));
            }""")
            expect(page.locator(".arcade-run-row")).to_have_css("bottom", "300px")
            page.locator("#arcade-mobile-help").click()
            expect(page.locator("#course-arcade-help")).to_have_attribute("open", "")
            page.evaluate("delete visualViewport.height")
            expect(page.locator("#course-arcade-example")).to_be_visible()
            assert [r.split("/")[-2] for r in requests if r.endswith("/lesson.json")] == ["p01"]
            assert [r.split("/")[-1] for r in requests if r.endswith("-data.js")] == ["p01-data.js"]
            page.locator("#course-arcade-example").click()
            expect(page.locator("#bps-example-dialog")).to_be_visible()
            page.locator("#bps-example-close").click()
            expect(page.locator("#bps-example-dialog")).to_be_hidden()
            editor = page.locator(".CodeMirror")
            editor.evaluate("""el => el.CodeMirror.setValue('print(specimen, ":", fields)')""")
            page.locator("#course-arcade-action").click()
            expect(page.locator("#course-arcade-feedback")).to_contain_text("Store the result in report", timeout=55000)
            editor.evaluate("""(el, code) => el.CodeMirror.setValue(code)""", 'report = f"{specimen}: {fields} fields"')
            page.locator("#course-arcade-action").click()
            expect(page.locator("#course-arcade-feedback")).to_contain_text("Your report contains the right label")
            editor.evaluate("""(el, code) => el.CodeMirror.setValue(code)""",
                            'report = f"{specimen}: {fields} fields"\nprint(report)')
            page.locator("#course-arcade-action").click()
            expect(page.locator("#course-arcade-action")).to_have_text("Next challenge →", timeout=55000)
            page.locator("#course-arcade-action").click()
            expect(page.locator("#course-arcade-position")).to_contain_text("Challenge 2 of")
            page.locator("#nav-toggle").click()
            page.locator("#bps-chapter-select").select_option("P04")
            expect(page.locator("#course-arcade-title")).to_have_text("Map specimen IDs to metadata")
            page.evaluate("document.querySelector('.CodeMirror').CodeMirror.setValue('print(123)')")
            canonical = page.evaluate("window.BioPythonStudioBridge.readCode()")
            for skin in ("studio", "arcade"):
                page.locator("#display-options summary").click()
                page.locator("#exercise-skin").select_option(skin)
                page.locator("#display-options summary").click()
                assert page.evaluate("window.BioPythonStudioBridge.readCode()") == canonical
                displayed = page.evaluate("document.querySelector('.CodeMirror').CodeMirror.getValue()")
                assert displayed == ("print(123)" if skin == "arcade" else canonical)

            page.goto(url + "exopher-arcade.html")
            page.locator("#watch").click()
            expect(page.locator("#bps-example-dialog")).to_be_visible()
            page.locator("#bps-example-close").click()
            page.locator("#code").fill("total = 5")
            page.evaluate("""() => {
                const viewport = window.visualViewport;
                Object.defineProperty(viewport, "height", {
                    configurable: true, value: document.documentElement.clientHeight - 300
                });
                viewport.dispatchEvent(new Event("resize"));
            }""")
            expect(page.locator("#skip")).to_be_hidden()
            dock = page.locator(".run-actions")
            expect(dock).to_have_css("position", "fixed")
            expect(dock).to_have_css("bottom", "300px")
            page.locator("#mobile-help").click()
            expect(page.locator("#nudge-text")).to_be_visible()
            expect(page.locator("#watch")).to_be_visible()
            expect(page.locator("#code")).to_have_value("total = 5")
            page.locator("#code").focus()
            page.locator("#check").click()
            expect(page.locator("#skip")).to_be_visible(timeout=55000)
            expect(dock).to_have_css("position", "static")
            page.evaluate("delete window.visualViewport.height")
            expect(page.locator("#failure-detail")).to_contain_text("total == 7", timeout=55000)
            page.locator("#code").fill("print(sum(counts))")
            page.locator("#check").click()
            expect(page.locator("#feedback")).to_contain_text("You printed 5, the right number", timeout=55000)
            expect(page.locator("#next")).to_be_hidden()
            page.locator("#code").fill("total = sum(counts)")
            page.locator("#check").click()
            expect(page.locator("#feedback")).to_contain_text("Practiced with help", timeout=55000)

            solutions = (
                "import csv, io\ncounts=[int(r['exophers']) for r in csv.DictReader(io.StringIO(csv_text))]",
                "totals={}\nfor r in rows:\n w=r['worm']; totals[w]=totals.get(w,0)+r['exophers']",
                "import csv, io\ntotals={}\nfor r in csv.DictReader(io.StringIO(csv_text)):\n"
                " w=r['worm']; totals[w]=totals.get(w,0)+int(r['exophers'])",
            )
            for code in solutions:
                page.locator("#next").click()
                page.locator("#code").fill(code)
                page.locator("#check").click()
                expect(page.locator("#feedback")).to_contain_text("Passed", timeout=55000)

            page.locator("#next").click()
            page.locator("#review").click()
            expect(page.locator("#position")).to_have_text("Review")
            expect(page.locator("#code")).not_to_have_value("total = sum(counts)")
            page.locator("#code").fill("total = sum(counts)")
            page.reload()
            expect(page.locator("#code")).to_have_value("total = sum(counts)")
            page.locator("#check").click()
            expect(page.locator("#feedback")).to_contain_text("Passed", timeout=55000)
            assert not errors, errors
            print("Arcade browser checks passed")
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == "__main__":
    check_arcade()
