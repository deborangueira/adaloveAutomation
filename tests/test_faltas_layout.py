"""Aba Faltas simplificada: dois números (check-ins restantes, com os dias
completos, e % de faltas) e, na lateral, a presença por dia com o status de
cada chamada.
Tudo vem do JSON do report (build_faltas / absence_budget)."""

import dataclasses
import json

import pytest

from adalove.writers.html import _build_data, _render_template, write_html_dashboard
from tests.test_notas_faltas import STATUS, encontro, faltas_activities, section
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


def _open(browser, path, *, today=None, viewport=None):
    page = browser.new_page(viewport=viewport) if viewport else browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    if today:
        page.clock.set_fixed_time(today)
    page.goto(path.as_uri())
    page.click('.tab[data-view="faltas"]')
    settle(page)
    return page, errors


def settle(page):
    """Wait for the tab's entrance animation (.view.active → view-in, a
    translateY) to finish: geometry read mid-animation moves between two
    bounding_box() calls, which made layout assertions flaky."""
    page.evaluate("Promise.all(document.getAnimations().map(a => a.finished))")


def _metric(page, name):
    return page.locator(f'#faltas-summary [data-metric="{name}"]')


def _write_data(tmp_path, data):
    path = tmp_path / "dashboard.html"
    path.write_text(_render_template(json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    return path


# ── Dois números ─────────────────────────────────────────────────────────

def test_uniform_weights_show_single_number_and_full_days(tmp_path, browser):
    # 10 encontros × 3 × 2h = 60h → máx 12h = 6 check-ins; 2 faltas → restam 4 (8h = 1 dia de 6h).
    status = dataclasses.replace(STATUS, absences_percentage=0.07)
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(2, 2, 2)), {}, tmp_path,
                                student_status=status)
    page, errors = _open(browser, path)

    assert page.locator("#faltas-summary .faltas-number").count() == 2
    assert _metric(page, "usados").count() == 0

    remaining = _metric(page, "restantes")
    assert remaining.locator(".metric-value").inner_text() == "4"
    days = remaining.locator(".faltas-days-left")
    assert days.inner_text() == "ou 1 dia completo"
    assert "(6h)" in days.get_attribute("title")
    assert remaining.inner_text().split("\n")[-1] == "ou 1 dia completo"  # nothing else below
    assert page.locator(".faltas-bar").count() == 0

    pct = _metric(page, "percentual")
    assert pct.locator(".metric-value").inner_text().startswith("7%") and "de 20%" in pct.inner_text()
    assert "Faltam" not in pct.inner_text()
    assert pct.locator(".faltas-warning").count() == 0  # 0,07 ≈ 4/60: no divergence

    assert page.locator("#faltas-footnote").count() == 0
    assert page.locator("#faltas-note").is_hidden()  # no abono
    # Two cards side by side: same row, no empty third column.
    a, b = (page.locator(".faltas-number").nth(i).bounding_box() for i in range(2))
    grid = page.locator("#faltas-summary").bounding_box()
    assert a["y"] == b["y"] and b["x"] + b["width"] == pytest.approx(grid["x"] + grid["width"], abs=1)
    assert errors == []


def test_full_days_plural_and_none(tmp_path, browser):
    # 30 encontros × 6h = 180h → máx 36h → 6 dias completos.
    path = write_html_dashboard(encontros(30), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path)
    assert _metric(page, "restantes").locator(".faltas-days-left").inner_text() == "ou 6 dias completos"
    # 2 encontros × 6h = 12h → máx 2h: no full day.
    path = write_html_dashboard(encontros(2), section(), {}, tmp_path / "zero", student_status=STATUS)
    page, _ = _open(browser, path)
    assert _metric(page, "restantes").locator(".faltas-days-left").inner_text() == "ou nenhum dia completo"


def test_mixed_weights_show_alternatives_per_weight(tmp_path, browser):
    # 10 × (1+1+2) = 40h → máx 8h; faltas 1h + 2h = 3h → restam 5h: 5 de 1h ou 2 de 2h.
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(1, 1, 2)), {}, tmp_path,
                                student_status=STATUS)
    page, errors = _open(browser, path)

    remaining = _metric(page, "restantes")
    options = remaining.locator(".faltas-options .metric-value")
    assert options.all_inner_texts() == ["5\nde 1h", "2\nde 2h"]
    assert remaining.locator(".faltas-or").inner_text() == "ou"
    # 5h restantes ÷ 4h por encontro (1+1+2) → 1 dia.
    assert remaining.locator(".faltas-days-left").inner_text() == "ou 1 dia completo"
    assert "(4h)" in remaining.locator(".faltas-days-left").get_attribute("title")
    assert errors == []


def test_percentage_prefers_api_and_flags_divergence(tmp_path, browser):
    # API 10%, but the chamadas give 4/60 ≈ 6,7%: discreet warning.
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path)
    pct = _metric(page, "percentual")
    assert pct.locator(".metric-value").inner_text().startswith("10%")
    assert "a Adalove informa 10%" in pct.locator(".faltas-warning").inner_text()


def test_percentage_falls_back_to_chamadas_without_api(tmp_path, browser):
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(), {}, tmp_path)
    page, _ = _open(browser, path)
    pct = _metric(page, "percentual")
    assert pct.locator(".metric-value").inner_text().startswith("6,7%")
    assert "Calculado pelas chamadas" in pct.inner_text()


def test_over_the_limit_is_danger(tmp_path, browser):
    # 2 encontros × 3 × 2h = 12h → máx 2h; 3 faltas = 6h.
    status = dataclasses.replace(STATUS, absences_percentage=0.5)
    path = write_html_dashboard(encontros(2, missed=[(0, 0), (0, 1), (0, 2)]), section(), {}, tmp_path,
                                student_status=status)
    page, _ = _open(browser, path)
    remaining = _metric(page, "restantes")
    assert remaining.locator(".metric-value").inner_text() == "0"
    assert "faltas-number--danger" in remaining.get_attribute("class")
    assert remaining.locator(".faltas-days-left").inner_text() == "ou nenhum dia completo"
    assert "Limite de faltas atingido" in _metric(page, "percentual").inner_text()


def test_allowance_gets_a_short_note_and_a_day_tag(tmp_path, browser):
    path = write_html_dashboard(faltas_activities(), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path)
    note = page.locator("#faltas-note")
    assert note.is_visible()
    assert "Abono em 1 dia" in note.inner_text()
    assert "restariam" in note.inner_text()
    row = page.locator(".day-row.has-absence").filter(has_text="Aula perdida")
    assert row.locator(".day-allowance").inner_text() == "Abono"
    assert "Atestado médico" in row.locator(".day-allowance").get_attribute("title")
    assert row.locator(".check-mark.falta").first.get_attribute("aria-label") == "Período 1 (2h): Falta (dia com abono)"
    assert errors == []


# ── Presença por dia ─────────────────────────────────────────────────────

def _week_with_today():
    """05/05 is "today": two past days (one with a falta), today unlaunched,
    two future days."""
    return [
        encontro("Planning", (0, 10, 10), date="2026-05-01T11:00:00.000Z"),
        encontro("Aula 2", (10, 10, 10), date="2026-05-04T11:00:00.000Z"),
        encontro("Aula de hoje", (-1, -1, -1), date="2026-05-05T11:00:00.000Z"),
        encontro("Aula futura", (-1, -1, -1), date="2026-05-06T11:00:00.000Z", week=2),
        encontro("Outra futura", (-1, -1, -1), date="2026-05-07T11:00:00.000Z", week=2),
    ]


def test_sidebar_lists_days_with_status_per_chamada(tmp_path, browser):
    path = write_html_dashboard(_week_with_today(), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path, today="2026-05-05T15:00:00")

    rows = page.locator("#faltas-days .day-row")
    assert rows.count() == 5
    assert page.locator("#faltas-days .days-week").all_text_contents() == ["Semana 1", "Semana 2"]

    first = rows.nth(0)
    assert "has-absence" in first.get_attribute("class")
    assert first.locator(".check-mark").all_inner_texts() == ["F", "P", "P"]
    assert first.locator(".check-mark").nth(0).get_attribute("aria-label") == "Período 1 (2h): Falta"
    assert first.locator(".check-mark").nth(1).get_attribute("aria-label") == "Período 2 (2h): Presente"

    today = rows.nth(2)
    assert "is-today" in today.get_attribute("class")
    assert today.get_attribute("aria-current") == "date"
    assert today.locator(".check-mark").nth(0).get_attribute("aria-label") == "Período 1 (2h): Não lançado"

    future = rows.nth(3)
    assert "is-future" in future.get_attribute("class")
    assert future.locator(".check-mark").all_inner_texts() == ["–", "–", "–"]
    assert future.locator(".check-mark").nth(2).get_attribute("aria-label") == "Período 3 (2h): Ainda não aconteceu"

    assert "1 dia com falta de 5 encontros" in page.locator(".days-count").inner_text()
    assert errors == []


def test_sidebar_scrolls_to_today_on_open(tmp_path, browser):
    path = write_html_dashboard(encontros(30), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path, today="2026-05-25T09:00:00", viewport={"width": 1440, "height": 700})
    scroll = page.locator(".days-scroll")
    assert scroll.evaluate("el => el.scrollTop") > 0
    box, row = scroll.bounding_box(), page.locator(".day-row.is-today").bounding_box()
    assert box["y"] <= row["y"] and row["y"] + row["height"] <= box["y"] + box["height"]
    # The page itself didn't move.
    assert page.evaluate("window.scrollY") == 0


# ── Robustez ─────────────────────────────────────────────────────────────

def test_hidden_turma_shows_only_the_notice(tmp_path, browser):
    path = write_html_dashboard(faltas_activities(), section(hide_attendance=True), {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path)
    assert "oculta a frequência" in page.locator("#view-faltas").inner_text()
    assert page.locator(".faltas-number").count() == 0
    assert page.locator(".day-row").count() == 0
    assert errors == []


def test_missing_budget_keeps_the_rest(tmp_path, browser):
    data = _build_data(encontros(4, missed=[(0, 0)]), section(), {}, student_status=STATUS)
    del data["faltas"]["budget"]
    page, errors = _open(browser, _write_data(tmp_path, data))
    assert _metric(page, "restantes").count() == 0
    assert page.locator(".faltas-days-left").count() == 0
    assert _metric(page, "percentual").locator(".metric-value").inner_text().startswith("10%")
    assert page.locator("#faltas-days .day-row").count() == 4
    assert page.locator(".render-error").count() == 0
    assert errors == []


def test_no_encontros_still_shows_numbers(tmp_path, browser):
    data = _build_data(encontros(2), section(), {}, student_status=STATUS)
    data["faltas"]["encontros"] = []
    page, errors = _open(browser, _write_data(tmp_path, data))
    assert page.locator(".faltas-number").count() == 2
    assert "Nenhum encontro encontrado" in page.locator("#faltas-days").inner_text()
    assert errors == []


def test_old_detailed_blocks_are_gone(tmp_path, browser):
    path = write_html_dashboard(faltas_activities(), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path)
    text = page.locator("#view-faltas").inner_text()
    for removed in ("Períodos com falta", "Encontros com falta", "Faltas restantes", "Check-ins usados",
                    "check-ins usados", "Faltam", "O limite é", "Todos", "Com falta"):
        assert removed not in text
    assert page.locator(".stat-card, .period-chip, .faltas-bar, .days-legend, .days-filter, #faltas-footnote").count() == 0
    assert page.locator('#faltas-days [role="tablist"]').count() == 0
    # Every day is listed, with the marks still labelled.
    assert page.locator(".day-row").count() == 5
    assert page.locator(".check-mark").first.get_attribute("aria-label").startswith("Período 1")
    assert page.locator("#export-faltas").is_visible()


@pytest.mark.parametrize("hours", [(2, 2, 2), (1, 1, 2)])
def test_narrow_screen_stacks_sidebar_below_without_overflow(tmp_path, browser, hours):
    path = write_html_dashboard(faltas_activities() + encontros(12, missed=[(3, 1)], start_day=8), section(hours=hours),
                                {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path, viewport={"width": 360, "height": 780})
    main = page.locator(".faltas-main").bounding_box()
    side = page.locator(".faltas-sidebar").bounding_box()
    assert side["y"] >= main["y"] + main["height"]
    a, b = (page.locator(".faltas-number").nth(i).bounding_box() for i in range(2))
    assert b["y"] >= a["y"] + a["height"]  # one card per row on phones
    assert page.evaluate("document.documentElement.scrollWidth") <= 360
    assert errors == []
