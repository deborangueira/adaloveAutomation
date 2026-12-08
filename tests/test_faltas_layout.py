"""Aba Faltas: hero com check-ins restantes (número + um bloco por dia
completo) e medidor semicircular de % de faltas com a marca de 20%; na
lateral, a presença por dia num calendário semana × dia da semana, com uma
marca por chamada. Tudo vem do JSON do report (build_faltas / absence_budget)."""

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


def _marks_fit_their_cells(page):
    """Every chamada mark stays inside its calendar cell (no overflow)."""
    return page.evaluate("""() => [...document.querySelectorAll('.cal .check-mark')].every(m => {
        const cell = m.closest('td').getBoundingClientRect(), r = m.getBoundingClientRect();
        return r.left >= cell.left - 0.5 && r.right <= cell.right + 0.5;
    })""")


# ── Hero: check-ins restantes ────────────────────────────────────────────

def test_uniform_weights_number_day_blocks_and_gauge(tmp_path, browser):
    # 10 encontros × 3 × 2h = 60h → máx 12h = 6 check-ins; 2 faltas → restam 4 (8h = 1 dia de 6h + 1 check-in).
    status = dataclasses.replace(STATUS, absences_percentage=0.07)
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(2, 2, 2)), {}, tmp_path,
                                student_status=status)
    page, errors = _open(browser, path)

    sections = page.locator("#faltas-summary > section")
    assert [sections.nth(i).get_attribute("data-metric") for i in range(sections.count())] == ["restantes", "percentual"]
    a, b = sections.nth(0).bounding_box(), sections.nth(1).bounding_box()
    assert a["y"] == b["y"] and b["x"] >= a["x"] + a["width"] - 1  # side by side

    budget = _metric(page, "restantes")
    assert budget.locator(".budget-number").inner_text() == "4"
    strip = budget.locator(".day-blocks")
    assert strip.get_attribute("aria-hidden") == "true"
    assert strip.locator(".day-block:not(.is-partial)").count() == 1
    assert strip.locator(".day-block:not(.is-partial) .day-slot").count() == 3
    assert strip.locator(".day-block.is-partial .day-slot").count() == 1  # the 4th check-in
    days = budget.locator(".budget-days")
    assert days.inner_text() == "ou 1 dia completo"
    assert "(6h)" in days.get_attribute("title")

    gauge = _metric(page, "percentual").locator("svg.gauge")
    assert gauge.get_attribute("role") == "img"
    assert gauge.get_attribute("aria-label") == "7% de faltas, limite de 20%"
    assert "gauge--ok" in gauge.get_attribute("class")
    assert gauge.locator(".gauge-number").text_content() == "7%"
    assert gauge.locator(".gauge-of").text_content() == "de 20%"
    assert gauge.locator(".gauge-limit-label").text_content() == "20%"
    assert gauge.locator(".gauge-value").count() == 1
    assert _metric(page, "percentual").locator(".gauge-detail, .faltas-warning").count() == 0

    assert page.locator("#faltas-note").is_hidden()  # no abono
    assert errors == []


def test_full_days_plural_none_and_cap(tmp_path, browser):
    # 30 encontros × 6h = 180h → máx 36h → 18 check-ins = 6 dias completos.
    path = write_html_dashboard(encontros(30), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path)
    budget = _metric(page, "restantes")
    assert budget.locator(".budget-days").inner_text() == "ou 6 dias completos"
    assert budget.locator(".day-block:not(.is-partial)").count() == 6
    assert budget.locator(".day-block.is-partial").count() == 0

    # 2 encontros × 6h = 12h → máx 2h = 1 check-in: no full day, one loose check-in.
    path = write_html_dashboard(encontros(2), section(), {}, tmp_path / "zero", student_status=STATUS)
    page, _ = _open(browser, path)
    budget = _metric(page, "restantes")
    assert budget.locator(".budget-days").inner_text() == "ou nenhum dia completo"
    assert budget.locator(".day-block:not(.is-partial)").count() == 0
    assert budget.locator(".day-block.is-partial .day-slot").count() == 1

    # Many days: at most 12 blocks plus "+N".
    data = _build_data(encontros(3), section(), {}, student_status=STATUS)
    data["faltas"]["budget"].update(remainingFullDays=20, remainingCalls=60, remainingHours=120)
    page, _ = _open(browser, _write_data(tmp_path, data))
    budget = _metric(page, "restantes")
    assert budget.locator(".day-block").count() == 12
    assert budget.locator(".day-more").inner_text() == "+8"
    assert budget.locator(".budget-days").inner_text() == "ou 20 dias completos"


def test_mixed_weights_options_and_days_read_without_double_ou(tmp_path, browser):
    # 10 × (1+1+2) = 40h → máx 8h; faltas 1h + 2h = 3h → restam 5h: 5 de 1h ou 2 de 2h; 1 dia de 4h.
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(hours=(1, 1, 2)), {}, tmp_path,
                                student_status=STATUS)
    page, errors = _open(browser, path)
    budget = _metric(page, "restantes")
    options = budget.locator(".budget-option")
    assert options.count() == 2
    assert options.nth(0).locator(".budget-number").inner_text() == "5"
    assert options.nth(0).locator(".budget-unit").inner_text() == "de 1h"
    assert options.nth(1).locator(".budget-number").inner_text() == "2"
    assert options.nth(1).locator(".budget-unit").inner_text() == "de 2h"
    assert budget.locator(".budget-or").count() == 1
    days = budget.locator(".budget-days")
    assert days.inner_text() == "equivale a 1 dia completo"
    assert "(4h)" in days.get_attribute("title")
    # One block per full day, its slots proportional to the period hours.
    slots = budget.locator(".day-block .day-slot")
    assert [slots.nth(i).evaluate("e => e.style.flexGrow") for i in range(slots.count())] == ["1", "1", "2"]
    assert budget.locator(".day-block.is-partial").count() == 0
    assert errors == []


# ── Hero: % de faltas ────────────────────────────────────────────────────

@pytest.mark.parametrize("pct, tone", [(0.0, "ok"), (0.16, "near"), (0.2, "over")])
def test_gauge_tone_follows_the_limit(tmp_path, browser, pct, tone):
    status = dataclasses.replace(STATUS, absences_percentage=pct)
    path = write_html_dashboard(encontros(10), section(), {}, tmp_path, student_status=status)
    page, _ = _open(browser, path)
    gauge = page.locator("svg.gauge")
    assert f"gauge--{tone}" in gauge.get_attribute("class")
    assert gauge.locator(".gauge-value").count() == (0 if pct == 0 else 1)
    if tone == "over":
        assert "limite atingido" in gauge.get_attribute("aria-label")
        assert page.locator(".gauge-detail.is-over").inner_text() == "Limite de faltas atingido"


def test_gauge_prefers_api_and_flags_divergence(tmp_path, browser):
    # API 10%, but the chamadas give 4/60 ≈ 6,7%: discreet warning.
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path)
    assert page.locator(".gauge-number").text_content() == "10%"
    assert "a Adalove informa 10%" in _metric(page, "percentual").locator(".faltas-warning").inner_text()


def test_gauge_falls_back_to_chamadas_without_api(tmp_path, browser):
    path = write_html_dashboard(encontros(10, missed=[(0, 0), (1, 2)]), section(), {}, tmp_path)
    page, _ = _open(browser, path)
    assert page.locator(".gauge-number").text_content() == "6,7%"
    assert page.locator(".gauge-detail").inner_text() == "Calculado pelas chamadas"


def test_over_the_limit_budget(tmp_path, browser):
    # 2 encontros × 3 × 2h = 12h → máx 2h; 3 faltas = 6h.
    status = dataclasses.replace(STATUS, absences_percentage=0.5)
    path = write_html_dashboard(encontros(2, missed=[(0, 0), (0, 1), (0, 2)]), section(), {}, tmp_path,
                                student_status=status)
    page, _ = _open(browser, path)
    budget = _metric(page, "restantes")
    assert "is-over" in budget.get_attribute("class")
    assert budget.locator(".budget-number").inner_text() == "0"
    assert budget.locator(".day-block").count() == 0
    assert budget.locator(".budget-days").inner_text() == "ou nenhum dia completo"


def test_allowance_note_and_calendar_tag(tmp_path, browser):
    path = write_html_dashboard(faltas_activities(), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path)
    note = page.locator("#faltas-note")
    assert note.is_visible()
    assert "Abono em 1 dia" in note.inner_text() and "restariam" in note.inner_text()
    day = page.locator('.cal-day[data-date="06/05/2026"]')
    tag = day.locator(".cal-allowance")
    assert tag.inner_text() == "A"
    assert "Atestado médico" in tag.get_attribute("aria-label")
    assert day.locator(".check-mark.falta").first.get_attribute("aria-label") == "Período 1 (2h): Falta (dia com abono)"
    assert errors == []


# ── Presença por dia (calendário) ────────────────────────────────────────

def _week_with_today():
    """05/05 (ter) is "today": sex 01/05 with a falta, seg 04/05 present,
    today unlaunched, qua/qui future."""
    return [
        encontro("Planning", (0, 10, 10), date="2026-05-01T11:00:00.000Z"),
        encontro("Aula 2", (10, 10, 10), date="2026-05-04T11:00:00.000Z"),
        encontro("Aula de hoje", (-1, -1, -1), date="2026-05-05T11:00:00.000Z"),
        encontro("Aula futura", (-1, -1, -1), date="2026-05-06T11:00:00.000Z", week=2),
        encontro("Outra futura", (-1, -1, -1), date="2026-05-07T11:00:00.000Z", week=2),
    ]


def test_calendar_weeks_by_weekday_with_marks_per_chamada(tmp_path, browser):
    path = write_html_dashboard(_week_with_today(), section(), {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path, today="2026-05-05T15:00:00")
    cal = page.locator("#faltas-days table.cal")
    assert cal.locator("thead th[scope=col]").all_text_contents() == ["seg", "ter", "qua", "qui", "sex"]
    rows = cal.locator("tbody tr")
    assert rows.count() == 2  # week of 27/04 and week of 04/05
    assert rows.nth(0).locator("th").get_attribute("aria-label") == "Semana 1"
    assert cal.locator("td.cal-empty").count() == 5  # seg–qui of the 1st week, sex of the 2nd

    first = page.locator('.cal-day[data-date="01/05/2026"]')
    assert "has-absence" in first.get_attribute("class")
    assert first.locator(".check-mark").all_inner_texts() == ["F", "P", "P"]
    assert first.locator(".check-mark").nth(0).get_attribute("aria-label") == "Período 1 (2h): Falta"
    assert first.locator(".check-mark").nth(1).get_attribute("title") == "Período 2 (2h): Presente"
    assert "Planning" in first.get_attribute("title") and "Planning" in first.locator(".sr-only").text_content()

    today = page.locator(".cal-day.is-today")
    assert today.get_attribute("data-date") == "05/05/2026"
    assert today.get_attribute("aria-current") == "date"
    assert "(hoje)" in today.get_attribute("title")
    assert today.locator(".check-mark").nth(0).get_attribute("aria-label") == "Período 1 (2h): Não lançado"

    future = page.locator('.cal-day[data-date="06/05/2026"]')
    assert "is-future" in future.get_attribute("class")
    assert future.locator(".check-mark").all_inner_texts() == ["–", "–", "–"]
    assert future.locator(".check-mark").nth(2).get_attribute("aria-label") == "Período 3 (2h): Ainda não aconteceu"
    assert errors == []


def test_calendar_adds_weekend_columns_and_marks_fit(tmp_path, browser):
    acts = _week_with_today() + [encontro("Sábado letivo", (10, 0, 10), date="2026-05-09T11:00:00.000Z")]
    path = write_html_dashboard(acts, section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path)
    assert page.locator(".cal thead th[scope=col]").all_text_contents() == ["seg", "ter", "qua", "qui", "sex", "sáb"]
    assert "has-absence" in page.locator('.cal-day[data-date="09/05/2026"]').get_attribute("class")
    assert _marks_fit_their_cells(page)


def test_calendar_scrolls_to_today_on_open(tmp_path, browser):
    path = write_html_dashboard(encontros(30), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path, today="2026-05-27T09:00:00", viewport={"width": 1440, "height": 420})
    scroll = page.locator(".days-scroll")
    assert scroll.evaluate("el => el.scrollHeight > el.clientHeight")
    assert scroll.evaluate("el => el.scrollTop") > 0
    box, cell = scroll.bounding_box(), page.locator(".cal-day.is-today").bounding_box()
    assert box["y"] <= cell["y"] and cell["y"] + cell["height"] <= box["y"] + box["height"]
    # The page itself didn't move.
    assert page.evaluate("window.scrollY") == 0


# ── Robustez ─────────────────────────────────────────────────────────────

def test_hidden_turma_shows_only_the_notice(tmp_path, browser):
    path = write_html_dashboard(faltas_activities(), section(hide_attendance=True), {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path)
    assert "oculta a frequência" in page.locator("#view-faltas").inner_text()
    assert page.locator(".faltas-hero, .gauge, .cal").count() == 0
    assert errors == []


def test_missing_budget_keeps_the_gauge_and_calendar(tmp_path, browser):
    data = _build_data(encontros(4, missed=[(0, 0)]), section(), {}, student_status=STATUS)
    del data["faltas"]["budget"]
    page, errors = _open(browser, _write_data(tmp_path, data))
    assert _metric(page, "restantes").count() == 0
    gauge_width = _metric(page, "percentual").bounding_box()["width"]
    hero_inner = page.locator("#faltas-summary").evaluate("el => el.clientWidth")  # without the border
    assert gauge_width == pytest.approx(hero_inner, abs=1)  # the gauge spans the hero
    assert page.locator(".gauge-number").text_content() == "10%"
    assert page.locator(".cal-day").count() == 4
    assert page.locator(".render-error").count() == 0
    assert errors == []


def test_no_encontros_still_shows_the_hero(tmp_path, browser):
    data = _build_data(encontros(2), section(), {}, student_status=STATUS)
    data["faltas"]["encontros"] = []
    page, errors = _open(browser, _write_data(tmp_path, data))
    assert page.locator("#faltas-summary > section").count() == 2
    assert page.locator(".day-block").count() == 0  # no encontro → no day shape
    assert "Nenhum encontro encontrado" in page.locator("#faltas-days").inner_text()
    assert errors == []


def test_removed_blocks_stay_removed(tmp_path, browser):
    path = write_html_dashboard(faltas_activities(), section(), {}, tmp_path, student_status=STATUS)
    page, _ = _open(browser, path)
    text = page.locator("#view-faltas").inner_text()
    for removed in ("Períodos com falta", "Encontros com falta", "Faltas restantes", "Check-ins usados",
                    "check-ins usados", "Faltam", "O limite é", "Todos", "Com falta", "dias com falta"):
        assert removed not in text
    assert page.locator(".stat-card, .period-chip, .faltas-bar, .days-legend, .days-filter, #faltas-footnote, "
                        ".days-count, .faltas-number").count() == 0
    assert page.locator('#faltas-days [role="tablist"]').count() == 0
    assert page.locator(".cal-day").count() == 5
    assert page.locator("#export-faltas").is_visible()


@pytest.mark.parametrize("hours", [(2, 2, 2), (1, 1, 2)])
def test_narrow_screen_stacks_without_overflow(tmp_path, browser, hours):
    # Weekend encontros included: the calendar gets 7 columns at 390px.
    path = write_html_dashboard(faltas_activities() + encontros(12, missed=[(3, 1)], start_day=8), section(hours=hours),
                                {}, tmp_path, student_status=STATUS)
    page, errors = _open(browser, path, viewport={"width": 390, "height": 844})
    main = page.locator(".faltas-main").bounding_box()
    side = page.locator(".faltas-sidebar").bounding_box()
    assert side["y"] >= main["y"] + main["height"]
    a, b = (page.locator("#faltas-summary > section").nth(i).bounding_box() for i in range(2))
    assert b["y"] >= a["y"] + a["height"] - 1  # hero halves stacked
    assert page.locator(".cal thead th[scope=col]").count() == 7
    assert _marks_fit_their_cells(page)
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert errors == []
