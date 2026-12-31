"""Movimento do dashboard: fade de opacidade nas trocas de aba e nas trocas
de conteúdo (sprint, disciplina, tipo, semana), o "Ver tudo" que acompanha a
altura, o botão Copiar que troca o rótulo sem mudar de largura, a pílula dos
segmentados e o simulador de notas que não recria o segmento clicado. Tudo
interrompível: depois de cliques rápidos não sobra animação nem opacidade
pela metade, e depois de uma tecla nada anima (exceto o giro do seletor em
roda de Projeto, Prova e Ponderadas, Story 1.1, testado no fim do arquivo)."""

import json

import pytest

from adalove.writers.html import _build_data, _render_template, write_html_dashboard
from tests.test_notas_faltas import STATUS, encontro, graded, section
from tests.test_projection import encontros


@pytest.fixture
def browser():
    sync_api = pytest.importorskip("playwright.sync_api")
    with sync_api.sync_playwright() as p:
        try:
            b = p.chromium.launch()
        except Exception as e:  # browser binaries not installed
            pytest.skip(f"Chromium indisponível: {e}")
        yield b
        b.close()


LONG_HTML = "".join(f"<p>Parágrafo {i} com texto suficiente para ocupar uma linha inteira do card.</p>" for i in range(30))


def _content_dashboard(tmp_path):
    """A dashboard whose Projeto, Prova and Ponderadas have two entries each,
    the first artifact long enough to collapse behind "Ver tudo"."""
    data = _build_data([encontro("Aula", (10, 10, 10))], section(), {"Prof A": "Programação"})
    data["projeto"] = [
        {"sprint": 1, "artifacts": [{"caption": "Artefato longo", "html": LONG_HTML}]},
        {"sprint": 2, "artifacts": [{"caption": "Artefato curto", "html": "<p>Curto.</p>"}]},
    ]
    subject = lambda name: {"name": name, "instrucoesBySprint": [{"sprint": 1, "titles": [f"Instrução {name}"]}],
                            "autoestudo": [f"Autoestudo {name}"], "links": ["https://example.com/a"], "books": []}
    data["prova"] = [subject("Programação"), subject("Matemática")]
    data["exports"]["prova"] = {"Programação": "# P", "Matemática": "# M"}
    data["ponderadas"] = [
        {"week": 1, "items": [{"caption": "Pond 1", "professor": "Prof A", "html": "<p>Um.</p>", "subject": "Programação", "weight": 1}]},
        {"week": 2, "items": [{"caption": "Pond 2", "professor": "Prof A", "html": "<p>Dois.</p>", "subject": "Programação", "weight": 2}]},
    ]
    path = tmp_path / "dashboard.html"
    path.write_text(_render_template(json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    return path


def _open(browser, path, **context):
    page = browser.new_page(**context)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(path.as_uri())
    return page, errors


def settle(page):
    page.evaluate("Promise.all(document.getAnimations().map(a => a.finished.catch(() => null)))")


# Script animations only: a click also starts the press scale's CSS transition.
SCRIPTED = "document.getAnimations().filter(a => !(a instanceof CSSTransition)).length"


def _opacity_animations(page, selector):
    """Running animations on the element itself whose keyframes touch opacity."""
    return page.evaluate("""s => document.querySelector(s).getAnimations()
        .filter(a => a.effect.getKeyframes().some(k => 'opacity' in k)).length""", selector)


def test_prova_renders_at_load_before_the_motion_block(tmp_path, browser):
    # Prova's first render runs at load and reads canAnimate: it must not hit the TDZ.
    page, errors = _open(browser, _content_dashboard(tmp_path))
    assert errors == []
    assert page.locator("#view-prova .render-error").count() == 0
    assert "Instrução Programação" in page.locator("#prova-content").text_content()


def test_tab_switch_fades_and_never_leaves_a_view_half_transparent(tmp_path, browser):
    page, errors = _open(browser, _content_dashboard(tmp_path))
    # First opening keeps the entrance; coming back to a seen tab is a plain fade.
    page.click('.tab[data-view="projeto"]')
    settle(page)
    page.click('.tab[data-view="calendario"]')
    assert _opacity_animations(page, "#view-calendario") == 1
    settle(page)

    # Re-clicking the active tab does not blink the view (the tab pill is out of scope here).
    page.click('.tab[data-view="calendario"]')
    assert page.evaluate("document.getElementById('view-calendario').getAnimations({ subtree: true }).length") == 0

    # Quick clicks across tabs: nothing left running or half-faded afterwards.
    for view in ("projeto", "calendario", "projeto", "calendario", "projeto"):
        page.click(f'.tab[data-view="{view}"]')
    settle(page)
    assert page.evaluate(SCRIPTED) == 0
    assert page.evaluate("getComputedStyle(document.getElementById('view-projeto')).opacity") == "1"
    assert errors == []


def test_keyboard_tab_switch_is_instant(tmp_path, browser):
    page, errors = _open(browser, _content_dashboard(tmp_path))
    page.click('.tab[data-view="projeto"]')
    settle(page)
    page.locator('.tab[data-view="projeto"]').press("ArrowLeft")
    assert page.evaluate(SCRIPTED) == 0
    assert errors == []


def test_content_swap_fades_ponderadas_only(tmp_path, browser):
    page, errors = _open(browser, _content_dashboard(tmp_path))
    page.click('.tab[data-view="prova"]')
    settle(page)

    nav = page.locator("#prova-nav [role=tab]")
    nav.nth(1).click()
    assert "Instrução Matemática" in page.locator("#prova-content").text_content()
    # Prova swaps at once: no fade on the container nor on the items.
    assert _opacity_animations(page, "#prova-content") == 0
    assert page.evaluate("[...document.querySelectorAll('#prova-content *')].every(n => !n.getAnimations().length)")
    settle(page)
    nav.nth(1).click()  # the subject already on screen: no blink
    assert page.evaluate(SCRIPTED) == 0

    kinds = page.locator("#prova-kind-filter [role=tab]")
    kinds.nth(1).click()
    assert "Autoestudo Matemática" in page.locator("#prova-content").text_content()
    assert _opacity_animations(page, "#prova-content") == 0
    settle(page)

    page.click('.tab[data-view="ponderadas"]')
    settle(page)
    page.locator("#ponderadas-nav [role=tab]").nth(1).click()
    assert "Pond 2" in page.locator("#ponderadas-content").text_content()
    assert _opacity_animations(page, "#ponderadas-content") == 1
    settle(page)
    assert errors == []


def test_kind_filter_pill_slides_between_segments(tmp_path, browser):
    page, errors = _open(browser, _content_dashboard(tmp_path))
    page.click('.tab[data-view="prova"]')
    settle(page)
    bar = page.locator("#prova-kind-filter")
    assert "pill-placed" in bar.get_attribute("class")
    # The copy carries no role: the tablist still has exactly its three tabs.
    assert bar.locator("[role=tab]").count() == 3
    bar.locator("[role=tab]").nth(2).click()
    assert page.evaluate("document.querySelector('.seg-highlight').getAnimations().length") == 1
    settle(page)
    clip = page.evaluate("getComputedStyle(document.querySelector('.seg-highlight')).clipPath")
    target = bar.locator("[role=tab]").nth(2).bounding_box()
    box = bar.bounding_box()
    left = float(clip.split("(")[1].split()[3].rstrip("px"))
    assert abs(box["x"] + left - target["x"]) < 3
    assert errors == []


def test_ver_tudo_follows_the_height_and_is_interruptible(tmp_path, browser):
    page, errors = _open(browser, _content_dashboard(tmp_path))
    page.click('.tab[data-view="projeto"]')
    settle(page)
    body = page.locator("#projeto-content .content-card-body").first
    toggle = page.locator("#projeto-content .ver-mais-btn").first
    collapsed = body.evaluate("e => e.style.maxHeight")
    assert toggle.get_attribute("aria-expanded") == "false"

    toggle.click()
    assert toggle.get_attribute("aria-expanded") == "true" and toggle.inner_text() == "Ver menos"
    assert body.evaluate("e => e.getAnimations().length") == 1
    # The mask stays on until the height lands.
    assert "expanded" not in body.get_attribute("class")
    settle(page)
    assert "expanded" in body.get_attribute("class")
    assert body.evaluate("e => e.style.maxHeight") == "none"

    # Two quick clicks: back to collapsed, nothing stuck.
    toggle.click()
    toggle.click()
    toggle.click()
    settle(page)
    assert toggle.get_attribute("aria-expanded") == "false" and toggle.inner_text() == "Ver tudo"
    assert "expanded" not in body.get_attribute("class")
    assert body.evaluate("e => e.style.maxHeight") == collapsed
    assert abs(body.bounding_box()["height"] - float(collapsed.rstrip("px"))) < 1

    # The "Ver tudo" still appears after switching sprints back and forth.
    nav = page.locator("#projeto-nav [role=tab]")
    nav.nth(1).click()
    nav.nth(0).click()
    settle(page)
    assert page.locator("#projeto-content .ver-mais-btn").count() == 1
    assert errors == []


def test_ver_tudo_jumps_with_reduced_motion(tmp_path, browser):
    page, errors = _open(browser, _content_dashboard(tmp_path), reduced_motion="reduce")
    page.click('.tab[data-view="projeto"]')
    settle(page)
    page.locator("#projeto-content .ver-mais-btn").first.click()
    body = page.locator("#projeto-content .content-card-body").first
    assert body.evaluate("e => e.getAnimations().length") == 0
    assert "expanded" in body.get_attribute("class")
    # Switching back to a seen tab still fades (opacity only), with no travel.
    page.click('.tab[data-view="calendario"]')
    frames = page.evaluate("""document.getElementById('view-calendario').getAnimations()
        .flatMap(a => a.effect.getKeyframes())""")
    assert frames and all("transform" not in k for k in frames)
    assert errors == []


def test_copy_button_keeps_its_width_and_never_sticks(tmp_path, browser):
    page, errors = _open(browser, _content_dashboard(tmp_path))
    page.click('.tab[data-view="projeto"]')
    settle(page)
    btn = page.locator("#projeto-content .copy-btn").first
    width = btn.bounding_box()["width"]
    btn.click()
    page.wait_for_function("document.querySelector('#projeto-content .copy-btn').classList.contains('copied')")
    btn.click()  # a second click within 1.2s used to keep "Copiado!" for good
    assert btn.bounding_box()["width"] == width
    assert btn.locator(".copy-done").get_attribute("aria-hidden") == "false"
    page.wait_for_function("!document.querySelector('#projeto-content .copy-btn').classList.contains('copied')",
                           timeout=3000)
    assert btn.locator(".copy-label").inner_text() == "Copiar"
    assert btn.locator(".copy-label").get_attribute("aria-hidden") == "false"
    assert btn.locator(".copy-done").get_attribute("aria-hidden") == "true"
    assert errors == []


def test_notas_mode_switch_keeps_the_clicked_segment_and_fades_the_row(tmp_path, browser):
    acts = [graded("Artefato 1", type=21, weight=45, grade="6.00", week=2),
            graded("Ponderada", type=11, weight=35, grade="-1.0", week=3, axis="COM")]
    path = write_html_dashboard(acts + encontros(10), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path)
    page.click('.tab[data-view="notas"]')
    settle(page)
    segment = page.locator('#notas-projection [role="tab"]', has_text="Por categoria")
    handle = segment.element_handle()
    segment.click()
    assert page.locator("#notas-projection .simulator-assumed").count() == 1
    assert _opacity_animations(page, "#notas-projection .simulator-assumed") == 1
    # Same button, still in the page and focused: the controls were not rebuilt.
    assert handle.evaluate("b => b.isConnected && document.activeElement === b")
    page.locator('#notas-projection [role="tab"]', has_text="Até o momento").click()
    assert page.locator("#notas-projection .simulator-assumed").count() == 0
    assert errors == []


# ── Wheel picker (Story 1.1): Projeto, Prova and Ponderadas turn a drum ──

LONG_SUBJECT = "Liderança e Gestão de Pessoas em Times Ágeis Multidisciplinares"


def _wheel_dashboard(tmp_path):
    """Ten semanas, five sprints and five disciplinas (one with a long name)."""
    data = _build_data([encontro("Aula", (10, 10, 10))], section(), {"Prof A": "Programação"})
    data["projeto"] = [{"sprint": i, "artifacts": [{"caption": f"Artefato {i}", "html": f"<p>Sprint {i}.</p>"}]}
                       for i in range(1, 6)]
    names = ["Programação", "Matemática", LONG_SUBJECT, "Negócios", "UX"]
    data["prova"] = [{"name": n, "instrucoesBySprint": [{"sprint": 1, "titles": [f"Instrução {n}"]}],
                      "autoestudo": [], "links": [], "books": []} for n in names]
    data["exports"]["prova"] = {n: "#" for n in names}
    data["ponderadas"] = [{"week": w, "items": [{"caption": f"Pond {w}", "professor": "Prof A", "html": "<p>x</p>",
                                                 "subject": "Programação", "weight": 1}]} for w in range(1, 11)]
    path = tmp_path / "dashboard.html"
    path.write_text(_render_template(json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    return path


def _open_logged(browser, path, **context):
    """_open plus console errors, so a broken wheel can't pass silently."""
    page = browser.new_page(**context)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(path.as_uri())
    return page, errors


def rest(page):
    """Wait for every drum to stop turning (its rAF loop drops .is-moving)."""
    page.wait_for_function("!document.querySelector('.nav-items.is-moving')", timeout=5000)


def _selected(page, nav):
    return page.locator(f"#{nav} [role=tab][aria-selected=true]").inner_text()


# Each tab's drawn state: opacity, scale (from the matrix) and centre offset
# from the window's middle, in DOM order.
DRUM = """nav => {
  const list = document.querySelector(`#${nav} .nav-items`);
  const box = list.getBoundingClientRect();
  const mid = box.top + box.height / 2;
  return [...list.querySelectorAll('[role=tab]')].map(b => {
    const r = b.getBoundingClientRect();
    const scale = parseFloat((b.style.transform.match(/scale\(([^)]+)\)/) || [0, 1])[1]);
    return { text: b.textContent, opacity: parseFloat(getComputedStyle(b).opacity),
             offset: (r.top + r.height / 2) - mid, scale };
  });
}"""


def test_wheel_replaces_the_source_list_with_the_same_aria(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path))
    expected = {
        "projeto-nav": ("Sprints do projeto", [f"Sprint {i}" for i in range(1, 6)]),
        "prova-nav": ("Disciplinas", ["Programação", "Matemática", LONG_SUBJECT, "Negócios", "UX"]),
        "ponderadas-nav": ("Semanas", [f"Semana {w:02d}" for w in range(1, 11)]),
    }
    for nav, (label, texts) in expected.items():
        view = nav.split("-")[0]
        page.click(f'.tab[data-view="{view}"]')
        settle(page)
        root = page.locator(f"#{nav}")
        assert "wheel" in root.get_attribute("class")
        tablist = root.locator("[role=tablist]")
        assert tablist.get_attribute("aria-orientation") == "vertical"
        assert tablist.get_attribute("aria-label") == label
        tabs = tablist.locator("[role=tab]")
        assert tabs.all_inner_texts() == texts  # DOM order kept
        assert [t.get_attribute("aria-selected") for t in tabs.all()] == ["true"] + ["false"] * (len(texts) - 1)
        assert [t.get_attribute("tabindex") for t in tabs.all()] == ["0"] + ["-1"] * (len(texts) - 1)
        # No visible label: the tablist's aria-label is the only name.
        assert root.locator(".nav-label").count() == 0
        assert root.locator("p").count() == 0
    # No color dot in the Prova drum; Prova keeps the 200px side column of
    # Projeto and Ponderadas (long names end in an ellipsis).
    assert page.locator("#prova-nav .has-dot").count() == 0
    for view in ("projeto", "prova", "ponderadas"):
        assert page.evaluate(
            f"getComputedStyle(document.querySelector('#view-{view} .split-layout')).gridTemplateColumns"
        ).startswith("200px")
    assert errors == []


def test_wheel_shows_five_rows_falling_off_moderately(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path))
    page.click('.tab[data-view="ponderadas"]')
    settle(page)
    tabs = page.locator("#ponderadas-nav [role=tab]")
    tabs.nth(2).click()
    rest(page)
    tabs.nth(4).click()
    rest(page)
    drum = page.evaluate(DRUM, "ponderadas-nav")
    visible = [d for d in drum if d["opacity"] > 0.05]
    assert [d["text"] for d in visible] == [f"Semana {w:02d}" for w in range(3, 8)]
    centre = drum[4]
    assert abs(centre["offset"]) < 1 and centre["opacity"] == 1 and centre["scale"] == 1
    # Neighbours ~85% / 0.6, second neighbours ~70% / 0.3, above and below.
    for d, (size, alpha) in ((1, (0.85, 0.6)), (2, (0.70, 0.3))):
        for i in (4 - d, 4 + d):
            assert abs(drum[i]["opacity"] - alpha) < 0.02
            assert abs(drum[i]["scale"] - size) < 0.01
    assert drum[3]["offset"] < 0 < drum[5]["offset"]
    # The chosen item stands out by color and weight only: no pill behind it.
    style = page.evaluate("""() => { const s = getComputedStyle(document.querySelector('#ponderadas-nav .active'));
        return [s.fontWeight, s.backgroundColor]; }""")
    assert style == ["600", "rgba(0, 0, 0, 0)"]
    assert errors == []


def test_wheel_keeps_the_first_item_in_the_middle_with_empty_space_above(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path))
    page.click('.tab[data-view="projeto"]')
    settle(page)
    drum = page.evaluate(DRUM, "projeto-nav")
    assert abs(drum[0]["offset"]) < 1
    assert [d["text"] for d in drum if d["opacity"] > 0.05] == ["Sprint 1", "Sprint 2", "Sprint 3"]
    assert errors == []


def test_wheel_click_picks_at_once_and_turns_to_the_item(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path))
    page.click('.tab[data-view="projeto"]')
    settle(page)
    page.locator("#projeto-nav [role=tab]").nth(2).click()
    assert _selected(page, "projeto-nav") == "Sprint 3"
    assert "Artefato 3" in page.locator("#projeto-content").text_content()
    # Projeto swaps at once (no fade); the drum turns, scripted per frame.
    assert _opacity_animations(page, "#projeto-content") == 0
    assert "is-moving" in page.locator("#projeto-nav .nav-items").get_attribute("class")
    rest(page)
    assert abs(page.evaluate(DRUM, "projeto-nav")[2]["offset"]) < 1
    assert errors == []


def test_wheel_keys_move_one_item_with_a_turn_and_no_wrap(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path))
    page.click('.tab[data-view="ponderadas"]')
    settle(page)
    first = page.locator("#ponderadas-nav [role=tab]").first
    first.focus()
    first.press("ArrowUp")  # already the first: no wrap to the end
    assert _selected(page, "ponderadas-nav") == "Semana 01"
    page.keyboard.press("ArrowDown")
    assert _selected(page, "ponderadas-nav") == "Semana 02"
    assert page.evaluate("document.activeElement.textContent") == "Semana 02"
    assert "Pond 2" in page.locator("#ponderadas-content").text_content()
    # The exception in DESIGN.md: the drum turns after a key...
    assert "is-moving" in page.locator("#ponderadas-nav .nav-items").get_attribute("class")
    # ...but the content still swaps without a fade after a key.
    assert _opacity_animations(page, "#ponderadas-content") == 0
    page.keyboard.press("End")
    assert _selected(page, "ponderadas-nav") == "Semana 10"
    page.keyboard.press("ArrowDown")
    assert _selected(page, "ponderadas-nav") == "Semana 10"
    page.keyboard.press("Home")
    assert _selected(page, "ponderadas-nav") == "Semana 01"
    assert page.evaluate("document.activeElement.textContent") == "Semana 01"
    rest(page)
    assert abs(page.evaluate(DRUM, "ponderadas-nav")[0]["offset"]) < 1
    assert errors == []


def _record_picks(page, nav):
    page.evaluate("""nav => { window.__picks = [];
        new MutationObserver(ms => ms.forEach(m => { if (m.target.getAttribute('aria-selected') === 'true')
            window.__picks.push(m.target.textContent); }))
        .observe(document.querySelector(`#${nav} .nav-items`), { subtree: true, attributeFilter: ['aria-selected'] }); }""",
                  nav)


def test_wheel_follows_the_trackpad_changes_content_per_item_and_snaps(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path))
    page.click('.tab[data-view="ponderadas"]')
    settle(page)
    _record_picks(page, "ponderadas-nav")
    box = page.locator("#ponderadas-nav .nav-items").bounding_box()
    page.mouse.move(box["x"] + 40, box["y"] + box["height"] / 2)
    for _ in range(4):
        page.mouse.wheel(0, 27)  # 108px: three rows
        page.wait_for_timeout(16)
    rest(page)
    assert _selected(page, "ponderadas-nav") == "Semana 04"
    # Every item crossing the middle was picked on the way, in order.
    assert page.evaluate("window.__picks") == ["Semana 02", "Semana 03", "Semana 04"]
    assert "Pond 4" in page.locator("#ponderadas-content").text_content()
    # Landed exactly on an item.
    assert abs(page.evaluate(DRUM, "ponderadas-nav")[3]["offset"]) < 1
    # Past the start: it stretches, then comes back to the first item.
    for _ in range(12):
        page.mouse.wheel(0, -30)
        page.wait_for_timeout(16)
    rest(page)
    assert _selected(page, "ponderadas-nav") == "Semana 01"
    assert abs(page.evaluate(DRUM, "ponderadas-nav")[0]["offset"]) < 1
    # The page itself did not scroll under the drum.
    assert page.evaluate("window.scrollY") == 0
    assert errors == []


def test_wheel_is_dragged_on_phones_above_the_content(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path), viewport={"width": 390, "height": 844},
                                has_touch=True)
    page.click('.tab[data-view="ponderadas"]')
    settle(page)
    nav = page.locator("#ponderadas-nav .nav-items").bounding_box()
    content = page.locator("#ponderadas-content").bounding_box()
    assert nav["y"] + nav["height"] <= content["y"]
    assert page.evaluate(DRUM, "ponderadas-nav")[1]["offset"] > 0  # still a vertical drum
    # A slow drag up by two rows picks two items on the way and lands.
    x, y = nav["x"] + 60, nav["y"] + nav["height"] / 2
    _record_picks(page, "ponderadas-nav")
    page.mouse.move(x, y)
    page.mouse.down()
    for i in range(1, 25):
        page.mouse.move(x, y - 3 * i)
        page.wait_for_timeout(30)
    page.wait_for_timeout(150)  # hold still: no flick
    page.mouse.up()
    rest(page)
    assert _selected(page, "ponderadas-nav") == "Semana 03"
    assert page.evaluate("window.__picks") == ["Semana 02", "Semana 03"]
    assert "Pond 3" in page.locator("#ponderadas-content").text_content()
    assert abs(page.evaluate(DRUM, "ponderadas-nav")[2]["offset"]) < 1
    # The drag swallowed only its own click: a tap right after still picks.
    page.locator("#ponderadas-nav [role=tab]").nth(3).click()
    assert _selected(page, "ponderadas-nav") == "Semana 04"
    assert errors == []


def test_wheel_falls_back_to_the_plain_list_with_reduced_motion(tmp_path, browser):
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path), reduced_motion="reduce")
    for nav in ("projeto-nav", "prova-nav", "ponderadas-nav"):
        page.click(f'.tab[data-view="{nav.split("-")[0]}"]')
        settle(page)
        root = page.locator(f"#{nav}")
        assert "wheel" not in (root.get_attribute("class") or "")
        tabs = root.locator("[role=tab]")
        assert all(not t.get_attribute("style") for t in tabs.all())  # no drum transforms
        # No visible label (the tablist keeps its aria-label); every item
        # laid out in a column.
        assert root.locator(".nav-label").count() == 0
        assert root.locator("[role=tablist]").get_attribute("aria-label")
        boxes = [t.bounding_box() for t in tabs.all()]
        assert all(a["y"] < b["y"] for a, b in zip(boxes, boxes[1:]))
    # The plain list keeps today's keys: ArrowUp on the first wraps to the last.
    first = page.locator("#ponderadas-nav [role=tab]").first
    first.focus()
    first.press("ArrowUp")
    assert _selected(page, "ponderadas-nav") == "Semana 10"
    assert "Pond 10" in page.locator("#ponderadas-content").text_content()
    assert page.locator("#prova-nav .has-dot").count() == 0
    assert errors == []


def test_other_tablists_keep_their_behaviour(tmp_path, browser):
    # setupTablist's other consumers are untouched by the drum: they still
    # wrap around with the arrows and select on Home / End.
    page, errors = _open_logged(browser, _wheel_dashboard(tmp_path))
    page.click('.tab[data-view="prova"]')
    settle(page)
    kinds = page.locator("#prova-kind-filter [role=tab]")
    kinds.first.focus()
    kinds.first.press("ArrowLeft")
    assert kinds.nth(2).get_attribute("aria-selected") == "true"
    assert page.evaluate("document.activeElement.dataset.kind") == "links"
    page.keyboard.press("ArrowRight")
    assert kinds.first.get_attribute("aria-selected") == "true"
    page.keyboard.press("End")
    assert kinds.nth(2).get_attribute("aria-selected") == "true"
    assert page.locator("#prova-kind-filter").get_attribute("aria-orientation") == "horizontal"

    strip = page.locator('.tab[data-view="prova"]')
    strip.focus()
    strip.press("ArrowRight")
    assert page.locator('.tab[data-view="ponderadas"]').get_attribute("aria-selected") == "true"
    page.keyboard.press("Home")
    assert page.locator('.tab[data-view="calendario"]').get_attribute("aria-selected") == "true"
    page.keyboard.press("ArrowLeft")  # wraps to the last section
    last = page.locator(".tab[data-view]").last
    assert last.get_attribute("aria-selected") == "true"
    assert errors == []


def test_simulator_segments_keep_their_keys(tmp_path, browser):
    acts = [graded("Artefato 1", type=21, weight=45, grade="6.00", week=2),
            graded("Ponderada", type=11, weight=35, grade="-1.0", week=3, axis="COM")]
    path = write_html_dashboard(acts + encontros(10), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open_logged(browser, path)
    page.click('.tab[data-view="notas"]')
    settle(page)
    segment = page.locator('#notas-projection [role="tab"]', has_text="Até o momento")
    segment.focus()
    segment.press("ArrowRight")
    assert page.locator('#notas-projection [role="tab"]', has_text="Por categoria").get_attribute("aria-selected") == "true"
    assert page.locator("#notas-projection .simulator-assumed").count() == 1
    page.keyboard.press("ArrowRight")  # wraps back
    assert segment.get_attribute("aria-selected") == "true"
    assert errors == []
