"""Movimento do dashboard: fade de opacidade nas trocas de aba e nas trocas
de conteúdo (sprint, disciplina, tipo, semana), o "Ver tudo" que acompanha a
altura, o botão Copiar que troca o rótulo sem mudar de largura, a pílula dos
segmentados e o simulador de notas que não recria o segmento clicado. Tudo
interrompível: depois de cliques rápidos não sobra animação nem opacidade
pela metade, e depois de uma tecla nada anima."""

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
