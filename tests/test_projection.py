"""Notas projection / simulator and Faltas "faltas restantes" formulas
(adalove/report/projection.py), their wiring into the report and exports,
and parity with the JavaScript mirror used by the dashboard simulator."""

import copy
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from adalove.models.student_status import StudentStatus
from adalove.report.markdown import render_faltas, render_notas
from adalove.report.model import build_faltas, build_notas, build_report
from adalove.report.projection import DEFAULT_SETTINGS, absence_budget, project_grades, simulate_absences
from adalove.writers.html import write_html_dashboard
from tests.test_notas_faltas import STATUS, encontro, graded, section

SCRIPT_JS = Path(__file__).resolve().parents[1] / "adalove" / "writers" / "html_assets" / "script.js"


def item(group, weight, grade=None):
    return {"group": group, "weight": weight, "grade": grade}


def settings(**overrides):
    s = copy.deepcopy(DEFAULT_SETTINGS)
    s.update(overrides)
    return s


def module(others_grade, exam_grade=None):
    """Real-data shape: weights add up to 100, prova = 20."""
    return [
        item("prova", 20, exam_grade),
        item("projeto", 45, others_grade),
        item("ponderadas", 35, others_grade),
    ]


# ── Nota necessária na prova ─────────────────────────────────────────────

def test_folga_when_meta_is_already_guaranteed():
    r = project_grades(module(10))
    assert r["requiredRaw"] == pytest.approx(-5)  # (7×100 − 800) / 20
    assert r["required"] == 0
    assert r["status"] == "folga"
    assert r["projectedFinal"] == pytest.approx(8)


def test_impossivel_when_even_10_is_not_enough():
    r = project_grades(module(5))
    assert r["requiredRaw"] == pytest.approx(15)
    assert r["required"] == 10
    assert r["status"] == "impossivel"
    assert r["projectedFinal"] == pytest.approx(6)  # (400 + 20×10) / 100


def test_exigente_above_7():
    r = project_grades(module(6.5))
    assert r["required"] == pytest.approx(9)
    assert r["status"] == "exigente"
    assert r["projectedFinal"] == pytest.approx(7)


def test_exactly_7_is_still_alcancavel():
    r = project_grades(module(7))
    assert r["required"] == pytest.approx(7)
    assert r["status"] == "alcancavel"


def test_exam_already_graded_uses_real_grade():
    r = project_grades(module(7, exam_grade=8))
    assert r["examDone"] is True
    assert r["required"] is None and r["status"] is None
    assert r["projectedFinal"] == pytest.approx(7.2)


def test_module_without_exam():
    r = project_grades([item("projeto", 50, 8), item("ponderadas", 50)])
    assert r["hasExam"] is False and r["examDone"] is False
    assert r["required"] is None
    # The ungraded half keeps the average so far (8).
    assert r["projectedFinal"] == pytest.approx(8)


def test_no_grades_yet_assumes_default_7():
    r = project_grades(module(None))
    assert r["currentAverage"] is None
    assert r["required"] == pytest.approx(7)
    assert r["projectedFinal"] == pytest.approx(7)


def test_keep_average_mode_uses_weighted_average_so_far():
    items = [item("prova", 20), item("ponderadas", 40, 9), item("projeto", 40)]
    r = project_grades(items)
    assert r["currentAverage"] == pytest.approx(9)
    assert r["requiredRaw"] == pytest.approx((700 - 720) / 20)
    assert r["status"] == "folga"


def test_by_category_mode_uses_each_assumed_grade():
    items = [item("prova", 20), item("ponderadas", 40), item("projeto", 40, None)]
    s = settings(mode="categoria", assumed={"ponderadas": 10, "projeto": 5, "outras": 7})
    r = project_grades(items, s)
    assert r["required"] == pytest.approx((700 - 600) / 20)


def test_weight_scale_does_not_matter():
    # Weights summing to 1 or 100 give the same 0..10 results.
    big = project_grades([item("prova", 20), item("projeto", 45, 6), item("ponderadas", 35, 9)])
    small = project_grades([item("prova", 0.2), item("projeto", 0.45, 6), item("ponderadas", 0.35, 9)])
    for key in ("required", "projectedFinal", "currentAverage"):
        assert big[key] == pytest.approx(small[key])


def test_no_weight_means_no_projection():
    assert project_grades([]) is None


# ── Participação ─────────────────────────────────────────────────────────

def test_participation_changes_effective_target():
    a = project_grades(module(7), settings(participation="A"))
    assert a["effectiveTarget"] == pytest.approx(7 / 1.05)
    assert a["required"] == pytest.approx((700 / 1.05 - 560) / 20)
    assert a["projectedWithParticipation"] == pytest.approx(a["projectedFinal"] * 1.05)

    e = project_grades(module(7), settings(participation="E"))
    assert e["effectiveTarget"] == pytest.approx(7 / 0.85)
    assert e["status"] == "impossivel"


def test_unknown_participation_falls_back_to_b():
    assert project_grades(module(7), settings(participation="Z"))["multiplier"] == 1.0


# ── Report wiring ────────────────────────────────────────────────────────

def notas_acts():
    return [
        graded("Prova do Módulo", type=1, weight=20, grade="-1.0", week=9),
        graded("Artefato 1", type=21, weight=45, grade="6.00"),
        graded("Ponderada", type=11, weight=35, grade="9.00"),
    ]


def test_build_notas_emits_projection_with_defaults():
    p = build_notas(notas_acts(), section(), {}, STATUS)["projection"]
    assert p["defaults"] == DEFAULT_SETTINGS
    assert p["participation"]["A"] == 1.05
    assert p["assumedGroups"] == ["projeto", "ponderadas"]
    # (7×100 − 45×6 − 35×9) / 20
    assert p["result"]["required"] == pytest.approx((700 - 270 - 315) / 20)


def test_hidden_notas_have_no_projection():
    assert build_notas(notas_acts(), section(hide_grades=True), {}, STATUS)["projection"] is None


def test_notas_markdown_has_projection_with_defaults():
    md = render_notas(build_report(notas_acts(), section(), {}, student_status=STATUS))
    assert "## Projeção" in md
    assert "participação B" in md
    assert "- **Nota necessária na prova:** 5,75 (alcançável)" in md
    assert "- **Média final projetada:** 7,00" in md


def test_notas_markdown_exam_done():
    acts = notas_acts()
    acts[0] = graded("Prova do Módulo", type=1, weight=20, grade="8.00", week=9)
    md = render_notas(build_report(acts, section(), {}, student_status=STATUS))
    assert "já tem nota" in md
    assert "Nota necessária" not in md


# ── Faltas restantes ─────────────────────────────────────────────────────

def encontros(n, missed=(), start_day=1, **extra):
    """n encontros; `missed` = (encontro index, period index) pairs."""
    acts = []
    for k in range(n):
        att = [10, 10, 10]
        for e_idx, p_idx in missed:
            if e_idx == k:
                att[p_idx] = 0
        acts.append(encontro(f"Aula {k}", tuple(att), date=f"2026-05-{start_day + k:02d}T11:00:00.000Z", **extra))
    return acts


def test_uniform_weights_count_in_chamadas():
    # 10 encontros × 3 × 2h = 60h → máx 12h; 2 faltas = 4h.
    b = build_faltas(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(2, 2, 2)), {}, None)["budget"]
    assert b["unit"] == "chamadas" and b["weight"] == 2
    assert (b["totalHours"], b["maxAllowedHours"], b["missedHours"], b["remainingHours"]) == (60, 12, 4, 8)
    assert (b["remainingCalls"], b["maxAllowedCalls"], b["missedCalls"]) == (4, 6, 2)
    assert b["remainingByWeight"] is None


def test_mixed_weights_count_in_hours_with_alternatives():
    # 10 × (1+1+2) = 40h → máx 8h; faltas: 1h + 2h = 3h → restam 5h.
    b = build_faltas(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(1, 1, 2)), {}, None)["budget"]
    assert b["unit"] == "horas" and b["weight"] is None
    assert (b["totalHours"], b["maxAllowedHours"], b["missedHours"], b["remainingHours"]) == (40, 8, 3, 5)
    assert b["remainingByWeight"] == [{"weight": 2, "calls": 2}, {"weight": 1, "calls": 5}]


def test_without_hours_each_chamada_weighs_1():
    b = build_faltas(encontros(10, missed=[(0, 0)]), section(hours=(0, 0, 0)), {}, None)["budget"]
    assert b["unit"] == "chamadas" and b["weight"] == 1
    assert (b["totalHours"], b["maxAllowedCalls"], b["remainingCalls"]) == (30, 6, 5)


def test_pending_chamadas_count_toward_the_total():
    acts = encontros(5) + [encontro("Futura", (-1, -1, -1), date="2026-06-01T11:00:00.000Z")]
    b = build_faltas(acts, section(hours=(2, 2, 2)), {}, None)["budget"]
    assert b["totalHours"] == 36
    assert b["maxAllowedHours"] == 7  # floor(7.2)
    assert b["remainingCalls"] == 3  # floor(7 / 2)


def test_remaining_never_negative():
    b = build_faltas(encontros(2, missed=[(0, 0), (0, 1), (0, 2)]), section(), {}, None)["budget"]
    assert b["remainingHours"] == 0 and b["remainingCalls"] == 0


def test_absences_in_encontros_with_allowance_still_count_but_are_reported():
    acts = encontros(9) + [encontro("Aula abonada", (0, 0, 0), date="2026-05-30T11:00:00.000Z",
                                    absenceAllowanceTypeName="Atestado médico")]
    b = build_faltas(acts, section(hours=(2, 2, 2)), {}, None)["budget"]
    assert b["missedHours"] == 6 and b["missedWithAllowanceHours"] == 6
    assert b["remainingHours"] == 6  # 12 − 6
    assert b["remainingIfAllowanceExcused"] == 12


def test_matches_api_percentage_on_real_data_shape():
    # 2026-2B-T17: 46 encontros × 6h, 15 faltas de 2h → API absencesPercentage 0.11.
    missed = [(k, 0) for k in range(15)]
    acts = encontros(28, missed=missed) + encontros(18, start_day=1, week=2)
    status = StudentStatus(absences_percentage=0.11, absences_count=0, done_evaluation_result=0, evaluation_result=0)
    b = build_faltas(acts, section(hours=(2, 2, 2)), {}, status)["budget"]
    assert b["totalHours"] == 276 and b["missedHours"] == 30
    assert b["localPercentage"] == pytest.approx(30 / 276)
    assert b["divergent"] is False
    assert (b["maxAllowedHours"], b["remainingCalls"]) == (55, 12)


def test_divergence_with_api_is_flagged():
    status = StudentStatus(absences_percentage=0.0, absences_count=0, done_evaluation_result=0, evaluation_result=0)
    b = build_faltas(encontros(10, missed=[(0, 0)]), section(), {}, status)["budget"]
    assert b["divergent"] is True
    assert b["apiPercentage"] == 0.0


def _real_shape_budget():
    # 2026-2B-T17: 46 encontros × 3 × 2h = 276h → máx 55h; 30h de faltas → restam 25h = 12 check-ins.
    missed = [(k, 0) for k in range(15)]
    acts = encontros(28, missed=missed) + encontros(18, start_day=1, week=2)
    return build_faltas(acts, section(hours=(2, 2, 2)), {}, None)["budget"]


def test_simulate_absences_uniform_weights():
    b = _real_shape_budget()
    r = simulate_absences(b, 3, base_percentage=0.11)
    assert (r["weight"], r["used"], r["maxCalls"], r["usedHours"]) == (2, 3, 12, 6)
    assert (r["remainingHours"], r["remainingCalls"], r["remainingFullDays"]) == (19, 9, 3)
    assert r["projectedPercentage"] == pytest.approx(0.11 + 6 / 276)
    assert r["remainingByWeight"] is None
    # Zero changes nothing; without the API figure the local one is the base.
    r0 = simulate_absences(b, 0)
    assert (r0["remainingCalls"], r0["remainingFullDays"]) == (12, 4)
    assert r0["projectedPercentage"] == pytest.approx(30 / 276)


def test_simulate_absences_clamps_to_what_fits():
    b = _real_shape_budget()
    assert simulate_absences(b, 40)["used"] == 12
    assert simulate_absences(b, 40)["remainingCalls"] == 0
    assert simulate_absences(b, -2)["used"] == 0


def test_simulate_absences_mixed_weights_by_chosen_weight():
    # 10 × (1+1+2) = 40h → máx 8h; faltas 3h → restam 5h.
    b = build_faltas(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(1, 1, 2)), {}, None)["budget"]
    light = simulate_absences(b, 1)  # the lightest weight by default
    assert (light["weight"], light["maxCalls"], light["remainingHours"]) == (1, 5, 4)
    assert light["remainingByWeight"] == [{"weight": 1, "calls": 4}, {"weight": 2, "calls": 2}]
    heavy = simulate_absences(b, 1, weight=2)
    assert (heavy["weight"], heavy["maxCalls"], heavy["remainingHours"]) == (2, 2, 3)
    assert heavy["remainingByWeight"] == [{"weight": 1, "calls": 3}, {"weight": 2, "calls": 1}]
    assert simulate_absences(b, 1, weight=7)["weight"] == 1  # unknown weight → the lightest


def test_simulate_absences_with_nothing_left():
    b = build_faltas(encontros(2, missed=[(0, 0), (0, 1), (0, 2)]), section(), {}, None)["budget"]
    r = simulate_absences(b, 3)
    assert (r["used"], r["maxCalls"], r["remainingCalls"]) == (0, 0, 0)


def test_js_simulate_absences_matches_python():
    node = shutil.which("node")
    if not node:
        pytest.skip("node indisponível")
    uniform = _real_shape_budget()
    mixed = build_faltas(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(1, 1, 2)), {}, None)["budget"]
    cases = [(uniform, 3, None, 0.11), (uniform, 40, None, None), (uniform, 0, None, None),
             (mixed, 1, None, None), (mixed, 2, 2, 0.05), (mixed, 9, 7, None)]
    program = (
        _js_projection_source()
        + "\nconst cases = JSON.parse(process.argv[1]);"
        + "\nconsole.log(JSON.stringify(cases.map(([b, u, w, p]) => simulateAbsences(b, u, w, p))));"
    )
    out = subprocess.run([node, "-e", program, json.dumps(cases)], capture_output=True, text=True, check=True).stdout
    for (b, u, w, p), js in zip(cases, json.loads(out)):
        py = simulate_absences(b, u, w, p)
        assert js.keys() == py.keys()
        for key, value in py.items():
            if isinstance(value, float):
                assert js[key] == pytest.approx(value), key
            else:
                assert js[key] == value, key


def test_absence_budget_with_no_chamadas():
    b = absence_budget([], True, 0.2)
    assert b["totalHours"] == 0 and b["remainingHours"] == 0 and b["localPercentage"] is None


def test_remaining_full_days_uniform():
    # 2+2+2 = 6h por encontro; restam 8h → 1 dia completo.
    b = build_faltas(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(2, 2, 2)), {}, None)["budget"]
    assert (b["fullDayHours"], b["remainingFullDays"]) == (6, 1)


def test_remaining_full_days_real_t17_shape():
    # 46 encontros × 6h = 276h → máx 55h; 15 faltas de 2h = 30h → restam 25h → 4 dias.
    missed = [(k, 0) for k in range(15)]
    acts = encontros(23, missed=missed) + encontros(23, start_day=1, **{"week": 5})
    b = build_faltas(acts, section(hours=(2, 2, 2)), {}, None)["budget"]
    assert (b["totalHours"], b["remainingHours"], b["remainingFullDays"]) == (276, 25, 4)


def test_remaining_full_days_mixed_weights():
    # 1+1+2 = 4h por encontro; 20 encontros = 80h → máx 16h; 3h faltadas → 13h → 3 dias.
    b = build_faltas(encontros(20, missed=[(0, 0), (1, 2)]), section(hours=(1, 1, 2)), {}, None)["budget"]
    assert (b["fullDayHours"], b["remainingHours"], b["remainingFullDays"]) == (4, 13, 3)


def test_remaining_full_days_without_hours_uses_periods():
    # Sem horas: 30 chamadas → máx 6; 1 falta → restam 5 check-ins ÷ 3 períodos → 1 dia.
    b = build_faltas(encontros(10, missed=[(0, 0)]), section(hours=(0, 0, 0)), {}, None)["budget"]
    assert (b["fullDayHours"], b["remainingCalls"], b["remainingFullDays"]) == (3, 5, 1)


def test_remaining_full_days_ignores_periods_without_hours():
    # Período 3 com 0h não existe: dia completo = 2+2 = 4h.
    b = build_faltas(encontros(10), section(hours=(2, 2, 0)), {}, None)["budget"]
    assert (b["fullDayHours"], b["remainingHours"], b["remainingFullDays"]) == (4, 8, 2)


def test_remaining_full_days_zero():
    # 2 encontros × 6h = 12h → máx 2h: não dá para faltar um dia inteiro.
    b = build_faltas(encontros(2), section(), {}, None)["budget"]
    assert b["remainingFullDays"] == 0
    b = build_faltas(encontros(2, missed=[(0, 0), (0, 1)]), section(), {}, None)["budget"]
    assert b["remainingFullDays"] == 0


def test_faltas_markdown_has_full_days():
    md = render_faltas(build_report(encontros(10, missed=[(0, 0), (1, 2)]), section(), {}, student_status=None))
    assert "- **Dias completos:** 1 dia completo (encontro inteiro = 6h)" in md
    md = render_faltas(build_report(encontros(2), section(), {}, student_status=None))
    assert "- **Dias completos:** nenhum dia completo" in md
    md = render_faltas(build_report(encontros(20), section(hours=(0, 0, 0)), {}, student_status=None))
    assert "- **Dias completos:** 4 dias completos (encontro inteiro = 3 chamadas)" in md


def test_hidden_faltas_have_no_budget():
    assert build_faltas(encontros(3), section(hide_attendance=True), {}, None)["budget"] is None


def test_faltas_markdown_uniform_and_mixed():
    md = render_faltas(build_report(encontros(10, missed=[(0, 0), (1, 2)]), section(), {}, student_status=None))
    assert "## Faltas restantes" in md
    assert "- **Restam:** 4 chamadas de 2h (máximo 6, já faltou 2)" in md

    md = render_faltas(build_report(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(1, 1, 2)), {}))
    assert "- **Restam:** 5h (máximo 8h, já faltou 3h)" in md
    assert "- **Em chamadas:** 2 chamadas de 2h **ou** 5 chamadas de 1h" in md


def test_faltas_markdown_shows_api_divergence():
    status = StudentStatus(absences_percentage=0.0, absences_count=0, done_evaluation_result=0, evaluation_result=0)
    md = render_faltas(build_report(encontros(10, missed=[(0, 0)]), section(), {}, student_status=status))
    assert "a Adalove informa 0%" in md


# ── JS mirror parity ─────────────────────────────────────────────────────

PARITY_CASES = [
    (module(10), settings()),
    (module(5), settings()),
    (module(6.5), settings(participation="C")),
    (module(7, exam_grade=8), settings()),
    (module(None), settings()),
    ([item("prova", 20), item("ponderadas", 40, 9), item("projeto", 40), item("outras", 5)], settings()),
    ([item("prova", 20), item("ponderadas", 40), item("projeto", 40)],
     settings(mode="categoria", assumed={"ponderadas": 10, "projeto": 5, "outras": 7}, participation="A")),
    ([item("projeto", 50, 8), item("ponderadas", 50)], settings(target=8)),
    ([], settings()),
]


def _js_projection_source() -> str:
    src = SCRIPT_JS.read_text(encoding="utf-8")
    match = re.search(r"// <projection>\n(.*?)// </projection>", src, re.S)
    assert match, "script.js lost its <projection> markers"
    return match.group(1)


def test_js_projection_matches_python():
    node = shutil.which("node")
    if not node:
        pytest.skip("node indisponível")
    multipliers = build_notas(notas_acts(), section(), {}, STATUS)["projection"]["participation"]
    program = (
        _js_projection_source()
        + "\nconst cases = JSON.parse(process.argv[1]);"
        + "\nconst m = JSON.parse(process.argv[2]);"
        + "\nconsole.log(JSON.stringify(cases.map(([items, s]) => projectGrades(items, s, m))));"
    )
    out = subprocess.run(
        [node, "-e", program, json.dumps(PARITY_CASES), json.dumps(multipliers)],
        capture_output=True, text=True, check=True,
    ).stdout
    for (items, s), js in zip(PARITY_CASES, json.loads(out)):
        py = project_grades(items, s)
        if py is None:
            assert js is None
            continue
        assert js.keys() == py.keys()
        for key, value in py.items():
            if isinstance(value, float):
                assert js[key] == pytest.approx(value), key
            else:
                assert js[key] == value, key


# ── Dashboard (browser) ──────────────────────────────────────────────────

def _browser(p):
    try:
        return p.chromium.launch()
    except Exception as e:  # browser binaries not installed
        pytest.skip(f"Chromium indisponível: {e}")


def test_simulator_recomputes_and_persists(tmp_path):
    sync_api = pytest.importorskip("playwright.sync_api")
    acts = notas_acts() + encontros(10, missed=[(0, 0)])
    path = write_html_dashboard(acts, section(), {}, tmp_path, student_status=STATUS)

    with sync_api.sync_playwright() as p:
        browser = _browser(p)
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(path.as_uri())
        page.click('.tab[data-view="notas"]')
        sim = page.locator("#notas-projection .simulator")
        headline = page.locator("#notas-headline")
        value = headline.locator(".lead-value")
        assert value.inner_text() == "5,75"  # default: meta 7, participação B

        sim.get_by_role("tab", name="E", exact=True).click()
        # (7/0.85 × 100 − 585) / 20 ≈ 11,9 → impossível
        assert "is-risk" in headline.get_attribute("class")
        assert "Média final projetada" in sim.inner_text()

        page.reload()
        page.click('.tab[data-view="notas"]')
        assert "is-risk" in page.locator("#notas-headline").get_attribute("class")
        page.click(".simulator-reset")
        assert page.locator("#notas-headline .lead-value").inner_text() == "5,75"

        page.click('.tab[data-view="faltas"]')
        assert "Ainda dá para faltar" in page.locator("#faltas-summary").text_content()
        assert errors == []
        browser.close()


def test_hidden_turma_has_no_simulator(tmp_path):
    sync_api = pytest.importorskip("playwright.sync_api")
    path = write_html_dashboard(notas_acts(), section(hide_grades=True), {}, tmp_path, student_status=STATUS)
    with sync_api.sync_playwright() as p:
        browser = _browser(p)
        page = browser.new_page()
        page.goto(path.as_uri())
        page.click('.tab[data-view="notas"]')
        assert page.locator(".simulator").count() == 0
        assert "oculta as notas" in page.locator("#view-notas").inner_text()
        browser.close()


def test_old_data_without_projection_or_budget_still_renders(tmp_path):
    """A long-running `adalove serve` whose Python predates these fields."""
    sync_api = pytest.importorskip("playwright.sync_api")
    from adalove.writers.html import _build_data, _render_template

    data = _build_data(notas_acts() + encontros(3), section(), {}, student_status=STATUS)
    del data["notas"]["projection"]
    del data["faltas"]["budget"]
    path = tmp_path / "dashboard.html"
    path.write_text(_render_template(json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")

    with sync_api.sync_playwright() as p:
        browser = _browser(p)
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(path.as_uri())
        page.click('.tab[data-view="notas"]')
        assert page.locator(".simulator").count() == 0
        assert page.locator("#notas-activities tbody tr").count() == 3
        assert page.locator("#notas-summary .metric-card").count() == 2
        page.click('.tab[data-view="faltas"]')
        summary = page.locator("#faltas-summary").text_content()
        assert "Ainda dá para faltar" not in summary
        assert "de faltas" in summary and "20%" in summary  # the ruler ends at the limit
        assert page.locator("#notas-headline").is_hidden()  # no projection, no headline
        assert page.locator("#faltas-days .cal-day").count() == len(data["faltas"]["encontros"])
        assert page.locator(".render-error").count() == 0
        assert errors == []
        browser.close()


def test_faltas_markdown_allowance_alternative_rounds_down_chamadas():
    # 9 encontros × 6h + 1 = 60h → máx 12h; 1 falta de 2h num encontro com abono.
    acts = encontros(9) + [encontro("Aula abonada", (0, 10, 10), date="2026-05-30T11:00:00.000Z",
                                    absenceAllowanceTypeName="Atestado médico")]
    # 61h total → máx 12h; only the abonada falta → 12h if excused = 6 chamadas.
    acts.append(encontro("Extra", (10, 10, 10), date="2026-05-31T11:00:00.000Z"))
    md = render_faltas(build_report(acts, section(hours=(2, 2, 1)), {}))
    assert "se o abono retirar essas faltas, restariam" in md

    md = render_faltas(build_report(acts[:-1] + [encontro("Extra", (10, 10, 10), date="2026-05-31T11:00:00.000Z")],
                                    section(hours=(2, 2, 2)), {}))
    # 66h → máx 13h; excused → 13h = 6 chamadas (not 6.5).
    assert "restariam 6 chamadas" in md
    assert "1 chamada de falta em encontros com abono" in md
