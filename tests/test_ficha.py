"""Aba Ficha, sub-aba Participação: um snapshot da "Ficha do aluno" salvo à
mão em ficha/payload.local.json (adalove/report/ficha.py). Os testes usam
tests/fixtures/ficha_payload.json, fictício e com a mesma estrutura do
FICHA_PAYLOAD real; o arquivo local, com dado pessoal, nunca é lido aqui."""

import copy
import json
from pathlib import Path

import pytest

from adalove.report.ficha import build_ficha, load_ficha
from adalove.writers.html import _build_data, _render_template, write_html_dashboard
from tests.test_faltas_layout import browser, settle  # noqa: F401  (fixture)
from tests.test_notas_faltas import STATUS, section
from tests.test_projection import encontros

FIXTURE = Path(__file__).parent / "fixtures" / "ficha_payload.json"
TODAY = "2099-04-08T12:00:00"  # três dias depois do snapshot (2099-04-05)


def payload() -> dict:
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


# ── Leitura do snapshot ─────────────────────────────────────────────────

def test_load_ficha_reads_participacao_and_distribuicao():
    f = load_ficha(FIXTURE)
    assert f["status"] == "ok"
    assert f["snapshotDate"] == "2099-04-05"
    assert f["turma"] == "2099-1A-T01"
    assert f["participacao"] == {
        "cicloFechado": False,
        "fechamentoPrevisto": "2099-04-10",
        "faixaProvavel": "C",
        "faixaMelhor": "B",
        "faixaPior": "C",
        "faixaOficial": None,
        "fatorOficial": None,
    }
    assert [r["faixa"] for r in f["distribuicao"]] == ["A", "B", "C", "D", "E"]
    assert f["distribuicao"][1] == {"faixa": "B", "alunosTurma": 10, "pctTurma": 50.0, "pctCota": 50, "origem": "estimada"}


def test_load_ficha_keeps_only_what_the_tab_draws():
    """Notas, histórico e CRA ficam fora do dashboard."""
    text = json.dumps(load_ficha(FIXTURE))
    for key in ("historico", "cra", "quartis", "user_id", "nota_final", "alunos_inteli"):
        assert key not in text


def test_load_ficha_missing_file(tmp_path):
    f = load_ficha(tmp_path / "nao-existe.json")
    assert f["status"] == "missing"
    assert f["source"].endswith("nao-existe.json")


@pytest.mark.parametrize("content", ["{nao é json", "[1, 2]"])
def test_load_ficha_invalid_file(tmp_path, content):
    path = tmp_path / "payload.local.json"
    path.write_text(content, encoding="utf-8")
    f = load_ficha(path)
    assert f["status"] == "invalid"
    assert f["error"]


def test_build_ficha_tolerates_missing_and_malformed_fields():
    p = payload()
    p["aluno"]["participacao"]["faixa_provavel"] = "Z"
    p["aluno"]["participacao"]["ciclo_fechado"] = "não"
    del p["aluno"]["historico_origem"]
    p["turma"]["participacao_distribuicao"] = list(reversed(p["turma"]["participacao_distribuicao"])) + [{"faixa": "?"}]
    f = build_ficha(p)
    assert f["participacao"]["faixaProvavel"] is None
    assert f["participacao"]["cicloFechado"] is None
    assert f["snapshotDate"] is None
    assert [r["faixa"] for r in f["distribuicao"]] == ["A", "B", "C", "D", "E"]
    assert build_ficha({})["distribuicao"] == []


def test_writer_never_reads_the_local_snapshot(tmp_path):
    """Sem `ficha`, o writer embute null: os testes nunca pegam o arquivo pessoal."""
    data = _build_data(encontros(2), section(), {}, student_status=STATUS)
    assert data["ficha"] is None


# ── Aba no navegador ────────────────────────────────────────────────────

def _write(tmp_path, ficha, turma="2099-1A-T01"):
    data = _build_data(encontros(3), section(), {}, student_status=STATUS, ficha=ficha)
    data["turma"] = turma
    path = tmp_path / "dashboard.html"
    path.write_text(_render_template(json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    return path


def _open(browser, path, viewport=None):
    page = browser.new_page(viewport=viewport) if viewport else browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.clock.set_fixed_time(TODAY)
    page.goto(path.as_uri())
    page.click('.tab[data-view="ficha"]')
    settle(page)
    return page, errors


def _metric(page, name):
    return page.locator(f'#ficha-content [data-metric="{name}"]')


def test_ficha_tab_sits_between_faltas_and_turma(browser, tmp_path):
    page, errors = _open(browser, _write(tmp_path, load_ficha(FIXTURE)))
    views = page.eval_on_selector_all(".tabs .tab", "ts => ts.map(t => t.dataset.view)")
    assert views[views.index("faltas") + 1] == "ficha"
    assert views[views.index("ficha") + 1] == "turma"
    assert page.locator("#view-ficha").is_visible()
    assert page.locator("#ficha-nav [role=tab]").all_inner_texts() == ["Participação"]
    assert errors == []


def test_participacao_open_cycle(browser, tmp_path):
    page, errors = _open(browser, _write(tmp_path, load_ficha(FIXTURE)))
    status = _metric(page, "status")
    assert status.locator(".ficha-headline").inner_text() == "A faixa oficial ainda não fechou"
    assert "Fechamento previsto: sex 10 abr" in status.inner_text()

    est = _metric(page, "estimativa")
    assert "Estimativa" in est.inner_text()
    assert " ".join(est.locator(".ficha-sentence").inner_text().split()) == \
        "Se o módulo encerrasse hoje, você estaria na faixa C"
    assert est.locator(".faixa-box").all_inner_texts() == ["A", "B", "C", "D", "E"]
    current = est.locator(".faixa-box.is-current")
    assert current.count() == 1 and current.inner_text() == "C"
    assert current.get_attribute("aria-current") == "true"
    assert "A · mais destaques" in est.inner_text() and "E · menos destaques" in est.inner_text()
    assert errors == []


def test_best_and_worst_case_bracket(browser, tmp_path):
    """faixa_provavel_melhor/pior, que a Ficha não mostra, viram um colchete
    sob as caixas que eles cobrem, sem nenhum cálculo local."""
    page, _ = _open(browser, _write(tmp_path, load_ficha(FIXTURE)))
    est = _metric(page, "estimativa")
    bracket = _metric(page, "melhor-pior")
    assert bracket.inner_text() == "B a C · melhor e pior caso"
    assert [b.inner_text() for b in est.locator(".faixa-box.in-range").all()] == ["B", "C"]
    assert est.locator('.faixa-box[data-faixa="B"]').get_attribute("aria-label") == "B: melhor caso"
    # The bracket spans exactly the B and C boxes.
    b = est.locator('.faixa-box[data-faixa="B"]').bounding_box()
    c = est.locator('.faixa-box[data-faixa="C"]').bounding_box()
    r = bracket.bounding_box()
    assert abs(r["x"] - b["x"]) < 1 and abs(r["x"] + r["width"] - (c["x"] + c["width"])) < 1
    assert "critério deles não é público" in est.inner_text()


def test_no_bracket_when_best_and_worst_match_the_estimate(browser, tmp_path):
    p = payload()
    p["aluno"]["participacao"]["faixa_provavel_melhor"] = "C"
    page, errors = _open(browser, _write(tmp_path, build_ficha(p) | {"source": "x.json"}))
    assert _metric(page, "melhor-pior").count() == 0
    assert page.locator(".faixa-box.in-range").count() == 0
    assert errors == []


def test_turma_distribution_with_quota_and_hoje(browser, tmp_path):
    page, _ = _open(browser, _write(tmp_path, load_ficha(FIXTURE)))
    turma = _metric(page, "turma")
    assert turma.locator(".panel-title").inner_text() == "Sua turma"
    rows = turma.locator(".faixa-bar-row")
    assert rows.count() == 5
    hoje = turma.locator(".faixa-today")
    assert hoje.count() == 1 and hoje.inner_text() == "HOJE"
    assert turma.locator('.faixa-bar-row[data-faixa="C"] .faixa-today').count() == 1
    b = turma.locator('.faixa-bar-row[data-faixa="B"]')
    assert " ".join(b.locator(".faixa-bar-figures").inner_text().split()) == "10 alunos 50% cota 50%"
    assert b.locator(".faixa-track").get_attribute("aria-label") == "Faixa B, 10 alunos, 50% da turma, cota de 50%"
    assert "As cotas são fixas: A 15%, B 50%, C 20%, D 10%, E 5%." in turma.inner_text()
    assert "distribuição estimada pela Ficha" in turma.inner_text()
    # Every track has the same width, and E (0%) has no bar.
    widths = {round(t.bounding_box()["width"]) for t in turma.locator(".faixa-track").all()}
    assert len(widths) == 1
    assert turma.locator('.faixa-bar-row[data-faixa="E"] .progress-bar span').count() == 0
    note = page.locator("#ficha-content .ficha-note").inner_text()
    assert "definida por cota" in note and "só entra na nota quando o ciclo fecha" in note


def test_snapshot_date_and_manual_update(browser, tmp_path):
    page, _ = _open(browser, _write(tmp_path, load_ficha(FIXTURE)))
    snap = _metric(page, "snapshot")
    assert snap.locator(".ficha-snapshot-date").inner_text() == "Snapshot da Ficha de dom 05 abr · há 3 dias"
    assert "Atualização manual" in snap.inner_text()
    assert "FICHA_PAYLOAD" in snap.inner_text()
    assert page.locator(".ficha-turma-warning").count() == 0


def test_snapshot_from_another_turma_is_flagged(browser, tmp_path):
    page, _ = _open(browser, _write(tmp_path, load_ficha(FIXTURE), turma="2099-1A-T02"))
    warning = page.locator(".ficha-turma-warning")
    assert warning.inner_text() == "Este snapshot é da turma 2099-1A-T01; o dashboard está na turma 2099-1A-T02."


def test_closed_cycle_shows_the_official_faixa(browser, tmp_path):
    p = copy.deepcopy(payload())
    p["aluno"]["participacao"]["ciclo_fechado"] = True
    p["aluno"]["faixa_participacao"].update({"faixa": "B", "fator": 1.0})
    page, errors = _open(browser, _write(tmp_path, build_ficha(p) | {"source": "x.json"}))
    assert _metric(page, "status").locator(".ficha-headline").inner_text() == "Sua faixa oficial é B"
    assert "Multiplicador ×1,00" in _metric(page, "status").inner_text()
    assert page.locator(".ficha-sentence").count() == 0
    assert page.locator(".faixa-box.is-current").inner_text() == "B"
    assert _metric(page, "melhor-pior").count() == 0
    assert errors == []


@pytest.mark.parametrize("ficha, expected", [
    (None, "Nenhum snapshot da Ficha"),
    ({"status": "missing", "source": "ficha/payload.local.json"}, "ficha/payload.local.json"),
    ({"status": "invalid", "source": "ficha/payload.local.json", "error": "Expecting value"}, "Não foi possível ler"),
])
def test_without_a_usable_snapshot_the_tab_explains(browser, tmp_path, ficha, expected):
    page, errors = _open(browser, _write(tmp_path, ficha))
    assert expected in page.locator("#view-ficha .empty-state").inner_text()
    assert page.locator("#view-ficha .render-error").count() == 0
    assert errors == []


def test_dashboard_from_older_python_without_ficha(browser, tmp_path):
    data = _build_data(encontros(2), section(), {}, student_status=STATUS)
    del data["ficha"]
    path = tmp_path / "dashboard.html"
    path.write_text(_render_template(json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    page, errors = _open(browser, path)
    assert "Dados indisponíveis" in page.locator("#view-ficha .empty-state").inner_text()
    assert errors == []


def test_phone_layout_does_not_overflow(browser, tmp_path):
    page, errors = _open(browser, _write(tmp_path, load_ficha(FIXTURE)), viewport={"width": 360, "height": 800})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    row = page.locator('.faixa-bar-row[data-faixa="C"]')
    track, figures = row.locator(".faixa-track").bounding_box(), row.locator(".faixa-bar-figures").bounding_box()
    assert figures["y"] > track["y"]  # the figures drop under the bar
    assert errors == []


def test_write_html_dashboard_embeds_the_snapshot(tmp_path):
    html = write_html_dashboard(encontros(2), section(), {}, tmp_path, student_status=STATUS,
                                ficha=load_ficha(FIXTURE)).read_text(encoding="utf-8")
    assert 'data-view="ficha"' in html
    assert '"faixaProvavel": "C"' in html
