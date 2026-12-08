"""Aba Notas reorganizada (cards, gráficos, simulador e tabela de atividades
com notas editáveis localmente): dados novos de build_notas (id estável,
acumulado), export Markdown, paridade das funções puras do script.js com o
Python e comportamento no navegador."""

import dataclasses
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from adalove.report.markdown import render_notas
from adalove.report.model import build_notas, build_report
from adalove.report.projection import notas_metrics
from adalove.writers.html import write_html_dashboard
from tests.test_notas_faltas import STATUS, graded, section
from tests.test_projection import encontros

SCRIPT_JS = Path(__file__).resolve().parents[1] / "adalove" / "writers" / "html_assets" / "script.js"


def with_uuid(activity, uuid):
    return dataclasses.replace(activity, uuid=uuid)


def acts():
    """Weights add up to 100 (real-data shape): prova 20, artefato 45, ponderada 35."""
    return [
        with_uuid(graded("Prova do Módulo", type=1, weight=20, grade="-1.0", week=9), "u-prova"),
        with_uuid(graded("Artefato 1", type=21, weight=45, grade="6.00", week=2), "u-art"),
        with_uuid(graded("Ponderada", type=11, weight=35, grade="9.00", week=3, axis="COM"), "u-pond"),
    ]


# ── build_notas: ids e acumulado ─────────────────────────────────────────

def test_items_carry_the_activity_uuid_as_id():
    notas = build_notas(acts(), section(), {}, STATUS)
    ids = {i["title"]: i["id"] for g in notas["groups"] for i in g["items"]}
    assert ids == {"Prova do Módulo": "u-prova", "Artefato 1": "u-art", "Ponderada": "u-pond"}


def test_item_ids_fall_back_to_week_and_title_and_stay_unique():
    a = [
        with_uuid(graded("Artefato", type=21, weight=2, grade="6.00", week=2), ""),
        with_uuid(graded("Artefato", type=21, weight=3, grade="-1.0", week=2), ""),
        with_uuid(graded("Outro", type=21, weight=3, grade="-1.0", week=4), "dup"),
        with_uuid(graded("Outro 2", type=21, weight=3, grade="-1.0", week=5), "dup"),
    ]
    ids = [i["id"] for g in build_notas(a, section(), {}, STATUS)["groups"] for i in g["items"]]
    assert ids == ["s02:Artefato", "s02:Artefato#2", "dup", "dup#2"]


def test_summary_and_groups_have_accumulated_in_module_points():
    notas = build_notas(acts(), section(), {}, STATUS)
    s = notas["summary"]
    assert s["accumulated"] == pytest.approx(5.85)  # (45×6 + 35×9) / 100
    assert s["accumulatedMax"] == pytest.approx(8.0)  # 10 × 80 / 100
    assert s["currentAverage"] == pytest.approx(585 / 80)
    groups = {g["key"]: g for g in notas["groups"]}
    assert groups["projeto"]["accumulated"] == pytest.approx(2.7)
    assert groups["projeto"]["share"] == pytest.approx(0.45)
    assert groups["prova"]["accumulated"] == 0
    assert sum(g["accumulated"] for g in notas["groups"]) == pytest.approx(s["accumulated"])


def test_notas_metrics_without_weight_is_none():
    assert notas_metrics([]) is None


def test_markdown_has_total_acumulado_and_group_acumulado():
    md = render_notas(build_report(acts(), section(), {}, student_status=STATUS))
    assert "- **Total acumulado:** 5,85 de 8,00 possíveis" in md
    assert "- **Média até o momento:** 7,31" in md
    assert "acumulado: 2,70 (45% do módulo)" in md


# ── Funções puras do script.js (node) ────────────────────────────────────

def _run_js(program: str, *args: str):
    node = shutil.which("node")
    if not node:
        pytest.skip("node indisponível")
    src = SCRIPT_JS.read_text(encoding="utf-8")
    block = re.search(r"// <projection>\n(.*?)// </projection>", src, re.S).group(1)
    out = subprocess.run([node, "-e", block + "\n" + program, *args], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


METRICS_CASES = [
    [{"group": "prova", "weight": 20, "grade": None}, {"group": "projeto", "weight": 45, "grade": 6.0},
     {"group": "ponderadas", "weight": 35, "grade": 9.0}],
    [{"group": "projeto", "weight": 2, "grade": None}, {"group": "outras", "weight": 3, "grade": 7.25}],
    [{"group": "ponderadas", "weight": 5, "grade": None}],
    [],
]


def test_js_notas_metrics_matches_python():
    js = _run_js("console.log(JSON.stringify(JSON.parse(process.argv[1]).map(notasMetrics)));", json.dumps(METRICS_CASES))
    for items, got in zip(METRICS_CASES, js):
        py = notas_metrics(items)
        if py is None:
            assert got is None
            continue
        cats = py.pop("categories")
        got_cats = got.pop("categories")
        assert got.keys() == py.keys()
        for key, value in py.items():
            assert got[key] == (pytest.approx(value) if value is not None else None), key
        assert [c["key"] for c in got_cats] == [c["key"] for c in cats]
        for gc, pc in zip(got_cats, cats):
            for key, value in pc.items():
                assert gc[key] == (pytest.approx(value) if isinstance(value, float) else value), key


def test_js_parse_grade_accepts_comma_or_dot_in_range_only():
    inputs = ["7,5", "7.5", " 10 ", "0", "8,456", ".5", "10,01", "-1", "", "abc", "1e1", "7,5,1", None]
    got = _run_js("console.log(JSON.stringify(JSON.parse(process.argv[1]).map(parseGrade)));", json.dumps(inputs))
    assert got == [7.5, 7.5, 10, 0, 8.46, 0.5, None, None, None, None, None, None, None]


def test_js_sanitize_and_apply_edits():
    program = """
const raw = {a: 8, gone: 5, b: 11, c: '7', d: 6.5};
const edits = sanitizeEdits(raw, ['a', 'b', 'c', 'd', 'e']);
const items = [{id: 'a', grade: null}, {id: 'd', grade: 9}, {id: 'e', grade: 4}];
console.log(JSON.stringify({edits, applied: applyEdits(items, edits), bad: sanitizeEdits([1, 2], ['0'])}));
"""
    got = _run_js(program)
    assert got["edits"] == {"a": 8, "d": 6.5}
    assert got["applied"] == [
        {"id": "a", "grade": 8, "originalGrade": None, "edited": True},
        {"id": "d", "grade": 6.5, "originalGrade": 9, "edited": True},
        {"id": "e", "grade": 4, "originalGrade": 4, "edited": False},
    ]
    assert got["bad"] == {}


# ── Navegador ────────────────────────────────────────────────────────────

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


def _open_notas(browser, path):
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(path.as_uri())
    page.click('.tab[data-view="notas"]')
    return page, errors


def _row(page, title):
    return page.locator("#notas-activities tbody tr").filter(has_text=title)


def test_layout_has_cards_charts_simulator_and_table(tmp_path, browser):
    path = write_html_dashboard(acts() + encontros(10, missed=[(0, 0)]), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open_notas(browser, path)

    metrics = page.locator("#notas-summary .metric-card")
    assert metrics.count() == 2
    assert "5,85" in metrics.nth(0).inner_text() and "/ 8,00 avaliados" in metrics.nth(0).inner_text()
    assert "7,31" in metrics.nth(1).inner_text()

    assert page.locator(".category-card, .distribution-ring, #notas-categories").count() == 0
    chart = page.locator("#notas-chart")
    assert "Distribuição do peso" not in chart.text_content()
    assert "Progresso por categoria" in chart.text_content()
    rows = page.locator("#notas-chart .progress-row")
    assert [rows.nth(k).locator(".progress-label").text_content() for k in range(rows.count())] == [
        "Ponderadas35%", "Artefatos45%", "Prova20%",
    ]
    assert page.locator("#notas-chart .progress-bar").count() == 3
    assert "do módulo" not in chart.text_content()
    assert page.locator("#notas-chart .progress-note").count() == 0
    assert metrics.nth(0).locator(".meta").count() == 0
    assert "pontos de peso" not in metrics.nth(0).inner_text()
    # No Faltas card here: attendance lives only in its own tab.
    assert "faltas" not in page.locator("#notas-layout").text_content().lower()

    assert "5,75" in page.locator("#notas-projection .simulator").inner_text()
    assert page.locator("#notas-activities tbody tr").count() == 3
    assert page.locator(".activities-discard").is_hidden()
    assert errors == []


def test_table_sorts_by_header_and_filters(tmp_path, browser):
    path = write_html_dashboard(acts(), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open_notas(browser, path)
    titles = lambda: page.locator("#notas-activities tbody .activity-title").all_inner_texts()

    assert titles() == ["Artefato 1", "Ponderada", "Prova do Módulo"]  # default: semana ↑
    page.locator(".th-grade .sort-btn").click()
    assert titles() == ["Artefato 1", "Ponderada", "Prova do Módulo"]  # nota ↑, sem nota last
    assert page.locator(".th-grade").get_attribute("aria-sort") == "ascending"
    page.locator(".th-grade .sort-btn").click()
    assert titles() == ["Ponderada", "Artefato 1", "Prova do Módulo"]  # nota ↓, sem nota still last
    page.locator(".th-weight .sort-btn").click()
    assert titles() == ["Prova do Módulo", "Ponderada", "Artefato 1"]

    page.select_option('select[aria-label="Filtrar por nota"]', "sem")
    assert titles() == ["Prova do Módulo"]
    page.select_option('select[aria-label="Filtrar por nota"]', "")
    page.select_option('select[aria-label="Filtrar por categoria"]', "ponderadas")
    assert titles() == ["Ponderada"]
    assert "1 de 3 atividades" in page.locator(".activities-count").inner_text()
    assert errors == []


def test_editing_grades_recomputes_persists_and_undoes(tmp_path, browser):
    path = write_html_dashboard(acts(), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open_notas(browser, path)
    total = page.locator("#notas-summary .metric-card").nth(0)
    sim = page.locator("#notas-projection .simulator")

    _row(page, "Artefato 1").locator(".grade-input").fill("8")
    # (45×8 + 35×9) / 100 = 6,75; prova: (700 − 675) / 20 = 1,25
    assert "6,75" in total.inner_text() and "Com edições" in total.inner_text()
    assert "Sem as edições: 5,85" in total.inner_text()
    assert "1,25" in sim.inner_text()
    # Progresso recomputes too: editing the open prova grades its 20 points.
    assert "20/20" not in page.locator("#notas-chart").inner_text()
    row = _row(page, "Artefato 1")
    assert "is-edited" in row.get_attribute("class")
    assert "original: 6,00" in row.locator(".simulated-tag").inner_text()
    assert page.locator(".activities-discard").is_visible()

    # Invalid text: flagged, not applied, restored on blur.
    inp = _row(page, "Ponderada").locator(".grade-input")
    inp.fill("11")
    assert inp.get_attribute("aria-invalid") == "true"
    assert "6,75" in total.inner_text()
    inp.fill("abc")
    assert "6,75" in total.inner_text()
    inp.blur()
    assert inp.input_value() == "9"
    assert inp.get_attribute("aria-invalid") is None

    # Comma decimal on the still-open prova → it counts as done.
    _row(page, "Prova do Módulo").locator(".grade-input").fill("9,5")
    assert "20/20" in page.locator("#notas-chart").inner_text()
    assert "Feita" in sim.inner_text()
    assert "Descartar 2 edições" in page.locator(".activities-discard").inner_text()

    page.reload()
    page.click('.tab[data-view="notas"]')
    assert _row(page, "Artefato 1").locator(".grade-input").input_value() == "8"
    assert "Feita" in page.locator("#notas-projection .simulator").inner_text()

    _row(page, "Prova do Módulo").locator(".grade-undo").click()
    assert "1,25" in page.locator("#notas-projection .simulator").inner_text()
    assert _row(page, "Prova do Módulo").locator(".grade-input").input_value() == ""
    assert _row(page, "Prova do Módulo").locator(".grade-undo").is_hidden()

    page.click(".activities-discard")
    assert "5,85" in page.locator("#notas-summary .metric-card").nth(0).inner_text()
    assert "5,75" in page.locator("#notas-projection .simulator").inner_text()
    assert page.locator(".activities-discard").is_hidden()
    assert page.evaluate("localStorage.getItem('adalove:notas-editadas:T1')") is None
    # The export never sees the edits.
    assert "| 02 | Artefato 1 | 45 | 6,00 |" in page.evaluate("JSON.parse(document.getElementById('data').textContent).exports.notas")
    assert errors == []


def test_stale_edits_are_dropped_on_load(tmp_path, browser):
    path = write_html_dashboard(acts(), section(), {}, tmp_path, student_status=STATUS)
    page = browser.new_page()
    page.goto(path.as_uri())
    page.evaluate("localStorage.setItem('adalove:notas-editadas:T1', JSON.stringify({'u-art': 8, 'sumiu': 5, 'u-pond': 42}))")
    page.reload()
    page.click('.tab[data-view="notas"]')
    assert json.loads(page.evaluate("localStorage.getItem('adalove:notas-editadas:T1')")) == {"u-art": 8}
    assert "Descartar 1 edição" in page.locator(".activities-discard").inner_text()


def test_hidden_turma_shows_only_the_notice(tmp_path, browser):
    path = write_html_dashboard(acts(), section(hide_grades=True), {}, tmp_path, student_status=STATUS)
    page, errors = _open_notas(browser, path)
    assert "oculta as notas" in page.locator("#view-notas").inner_text()
    assert page.locator(".activities-table").count() == 0
    assert page.locator("#view-notas .metric-card").count() == 0
    assert errors == []


def test_narrow_screen_stacks_sidebar_below(tmp_path, browser):
    path = write_html_dashboard(acts(), section(), {}, tmp_path, student_status=STATUS)
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.goto(path.as_uri())
    page.click('.tab[data-view="notas"]')
    main = page.locator(".notas-main").bounding_box()
    side = page.locator(".notas-sidebar").bounding_box()
    assert side["y"] >= main["y"] + main["height"]
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
