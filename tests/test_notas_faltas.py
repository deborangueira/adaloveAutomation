"""Abas Notas e Faltas: parsing dos campos do /userdata, montagem dos
resumos (report/model.py), exports Markdown e presença no dashboard.

Fixtures anonimizadas, no formato do dump real da API (inclusive os
booleanos que chegam como string "0"/"1")."""

import json

import pytest
from adalove.models.activity import Activity
from adalove.models.section_info import SectionInfo
from adalove.models.student_status import StudentStatus
from adalove.report.markdown import render_faltas, render_notas
from adalove.report.model import build_faltas, build_notas, build_report
from adalove.writers.html import write_html_dashboard


def api_activity(**overrides) -> dict:
    data = {
        "studentActivityUuid": "act-1",
        "caption": "Atividade",
        "description": None,
        "basicActivityURL": None,
        "professorName": "Prof A",
        "folderCaption": "Semana 02",
        "status": 1,
        "type": 2,
        "gradeWeight": 0,
        "gradeResult": "-1.0",
        "evaluated": 0,
        "isMakeupExamGrade": "0",
        "axisCaption": None,
        "date": "2026-05-04T11:00:00.000Z",
        "sort": 1,
        "attendance1": -1,
        "attendance2": -1,
        "attendance3": -1,
        "absenceAllowanceType": None,
        "absenceAllowanceTypeName": None,
        "absencePeriod": None,
        "absenceAllowanceReason": None,
        "ticketNumber": None,
    }
    data.update(overrides)
    return data


def section(hours=(2, 2, 2), hide_attendance=False, hide_grades=False) -> SectionInfo:
    return SectionInfo(
        "T1", "Módulo", "", "Orientador", "Grupo", "2026-05-04",
        period_hours=hours, hide_attendance=hide_attendance, hide_grades=hide_grades,
    )


STATUS = StudentStatus(absences_percentage=0.1, absences_count=999, done_evaluation_result=7.5, evaluation_result=4.0)


def graded(caption, type, weight, grade, week=2, axis=None, professor="Prof A", date="2026-05-04T11:00:00.000Z"):
    return Activity.from_api(api_activity(
        caption=caption, type=type, gradeWeight=weight, gradeResult=grade,
        evaluated=1 if float(grade) >= 0 else 0, axisCaption=axis, professorName=professor,
        folderCaption=f"Semana {week:02d}", date=date,
    ))


def encontro(caption, att, type=2, date="2026-05-04T11:00:00.000Z", week=1, professor="Prof A", **extra):
    return Activity.from_api(api_activity(
        caption=caption, type=type, attendance1=att[0], attendance2=att[1], attendance3=att[2],
        date=date, folderCaption=f"Semana {week:02d}", professorName=professor, **extra,
    ))


# ── Parsing ──────────────────────────────────────────────────────────────

def test_activity_parses_attendance_and_evaluation_fields():
    a = Activity.from_api(api_activity(attendance1=0, attendance2=10, attendance3=-1, evaluated=1, gradeResult="9.00"))
    assert a.attendance == (0, 10, -1)
    assert a.evaluated is True
    assert a.grade_result == 9.0
    assert a.has_grade


def test_string_zero_flag_is_false():
    # isMakeupExamGrade comes as "0" in the real API — bool("0") would be True.
    assert Activity.from_api(api_activity(isMakeupExamGrade="0")).is_makeup_exam_grade is False
    assert Activity.from_api(api_activity(isMakeupExamGrade="1")).is_makeup_exam_grade is True


def test_missing_or_invalid_values_fall_back_to_defaults():
    data = api_activity(gradeResult=None, attendance1=None, attendance2="x")
    del data["attendance3"]
    a = Activity.from_api(data)
    assert a.grade_result == -1.0 and not a.has_grade
    assert a.attendance == (-1, -1, -1)
    assert not a.has_absence_allowance


def test_activity_parses_absence_allowance():
    a = Activity.from_api(api_activity(
        absenceAllowanceType=3, absenceAllowanceTypeName="Atestado médico",
        absencePeriod="1", absenceAllowanceReason="Consulta", ticketNumber=12345,
    ))
    assert a.has_absence_allowance
    assert a.absence_allowance_type == "3"
    assert a.absence_allowance_type_name == "Atestado médico"
    assert a.absence_period == "1"
    assert a.ticket_number == "12345"


def test_section_parses_hours_and_hide_flags_sent_as_strings():
    s = SectionInfo.from_api({"section": {
        "sectionCaption": "T1", "sectionHoursOne": "2", "sectionHoursTwo": "2", "sectionHoursThree": "1.5",
        "sectionHideAttendance": "0", "sectionHideGrades": "1",
    }})
    assert s.period_hours == (2.0, 2.0, 1.5)
    assert s.hide_attendance is False
    assert s.hide_grades is True


def test_section_defaults_when_fields_absent():
    s = SectionInfo.from_api({"section": {}})
    assert s.period_hours == (0.0, 0.0, 0.0)
    assert not s.hide_attendance and not s.hide_grades


# ── Notas ────────────────────────────────────────────────────────────────

def notas_activities():
    return [
        graded("Prova do Módulo", type=1, weight=20, grade="-1.0", week=9),
        graded("Artefato 1", type=21, weight=2, grade="6.00", week=2),
        graded("Artefato 2", type=21, weight=3, grade="-1.0", week=4),
        graded("Ponderada COM", type=11, weight=3, grade="9.00", week=3, axis="COM", professor="Prof B"),
        graded("Ponderada MTF", type=11, weight=4, grade="7.00", week=5, axis="MTF", professor="Prof C"),
        # Not graded: ignored by Notas.
        graded("Autoestudo livre", type=11, weight=0, grade="-1.0"),
        encontro("Aula", (10, 10, 10)),
    ]


def test_notas_summary_counts_and_api_averages():
    notas = build_notas(notas_activities(), section(), {}, STATUS)
    s = notas["summary"]
    assert notas["hidden"] is False
    assert (s["gradedCount"], s["totalCount"]) == (3, 5)
    assert (s["gradedWeight"], s["totalWeight"]) == (9, 32)
    assert s["evaluationResult"] == 4.0
    assert s["doneEvaluationResult"] == 7.5


def test_notas_groups_by_kind_with_weighted_average():
    groups = {g["key"]: g for g in build_notas(notas_activities(), section(), {}, STATUS)["groups"]}
    assert [g for g in groups] == ["prova", "projeto", "ponderadas"]
    assert groups["prova"]["items"][0]["grade"] is None
    assert groups["prova"]["average"] is None
    assert groups["projeto"]["average"] == 6.0  # only the graded artifact counts
    # (3×9 + 4×7) / 7
    assert groups["ponderadas"]["average"] == round((27 + 28) / 7, 2)


def test_notas_ponderada_subject_prefers_teacher_mapping_then_axis():
    items = {
        i["title"]: i
        for g in build_notas(notas_activities(), section(), {"Prof B": "Liderança"}, STATUS)["groups"]
        for i in g["items"]
    }
    assert items["Ponderada COM"]["subject"] == "Liderança"
    assert items["Ponderada MTF"]["subject"] == "Matemática"
    assert items["Artefato 1"]["subject"] is None


def test_notas_without_student_status_has_no_api_averages():
    s = build_notas(notas_activities(), section(), {}, None)["summary"]
    assert s["evaluationResult"] is None and s["doneEvaluationResult"] is None


def test_notas_hidden_by_turma():
    assert build_notas(notas_activities(), section(hide_grades=True), {}, STATUS) == {
        "hidden": True, "summary": None, "groups": [], "projection": None,
    }


# ── Faltas ───────────────────────────────────────────────────────────────

def faltas_activities():
    return [
        encontro("Sprint Planning 1", (0, 10, 10), type=1, date="2026-05-04T11:00:00.000Z"),
        encontro("Aula de grafos", (10, 10, 10), date="2026-05-05T11:00:00.000Z"),
        encontro("Aula perdida", (0, 0, 0), date="2026-05-06T11:00:00.000Z",
                 absenceAllowanceTypeName="Atestado médico", ticketNumber="42"),
        encontro("Aula futura", (-1, -1, -1), date="2026-05-20T11:00:00.000Z", week=3),
        # Out of order on purpose: the list must come back sorted by date.
        encontro("Aula anterior", (10, 10, 10), date="2026-05-01T11:00:00.000Z"),
        # Not an encontro: ignored.
        graded("Ponderada", type=11, weight=3, grade="9.00"),
    ]


def test_faltas_summary_from_attendance_times_period_hours():
    s = build_faltas(faltas_activities(), section(hours=(2, 2, 2)), {}, STATUS)["summary"]
    assert s["missedPeriods"] == 4
    assert s["missedHours"] == 8
    assert s["launchedPeriods"] == 12
    assert s["launchedHours"] == 24
    assert s["encontrosComFalta"] == 2
    assert s["encontrosLancados"] == 4
    assert s["totalEncontros"] == 5
    assert s["encontrosComAbono"] == 1
    assert s["absencesPercentage"] == 0.1
    assert s["limit"] == 0.2
    assert s["remaining"] == pytest.approx(0.1)


def test_faltas_encontros_sorted_by_date_with_period_status():
    encontros = build_faltas(faltas_activities(), section(), {"Prof A": "Programação"}, STATUS)["encontros"]
    assert [e["title"] for e in encontros] == [
        "Aula anterior", "Planning 1", "Aula de grafos", "Aula perdida", "Aula futura",
    ]
    planning = encontros[1]
    assert planning["label"] == "Projeto" and planning["subject"] is None
    assert [p["status"] for p in planning["periods"]] == ["falta", "presente", "presente"]
    assert encontros[2]["label"] == "Programação"
    assert encontros[4]["launched"] is False
    assert encontros[3]["allowance"] == {
        "type": "Atestado médico", "reason": None, "period": None, "ticket": "42",
    }


def test_faltas_skips_periods_without_hours():
    encontros = build_faltas(faltas_activities(), section(hours=(2, 2, 0)), {}, STATUS)["encontros"]
    assert all(len(e["periods"]) == 2 for e in encontros)


def test_faltas_unknown_attendance_code_is_kept_visible():
    e = build_faltas([encontro("Aula", (5, 10, 10))], section(), {}, STATUS)["encontros"][0]
    assert e["periods"][0]["status"] == "outro"
    assert e["periods"][0]["code"] == 5


def test_faltas_hidden_by_turma():
    assert build_faltas(faltas_activities(), section(hide_attendance=True), {}, STATUS)["hidden"] is True


def test_faltas_does_not_expose_absences_count():
    # absencesCount's unit isn't confirmed — it must not be shown as if it were.
    faltas = build_faltas(faltas_activities(), section(), {}, STATUS)
    assert "999" not in json.dumps(faltas)


# ── Markdown ─────────────────────────────────────────────────────────────

def report(activities, sec=None):
    return build_report(activities, sec or section(), {}, student_status=STATUS)


def test_notas_markdown_has_summary_and_one_table_per_group():
    md = render_notas(report(notas_activities()))
    assert md.startswith("# Notas")
    assert "- **Média parcial (sobre o módulo inteiro):** 4,00" in md
    assert "- **Média do que já foi avaliado:** 7,50" in md
    assert "- **Atividades avaliadas:** 3 de 5" in md
    assert "- **Peso avaliado:** 9 de 32 pontos" in md
    assert "## Prova" in md and "## Artefatos de projeto" in md and "## Ponderadas" in md
    assert "| 09 | Prova do Módulo | 20 | Pendente | Prof A |" in md
    assert "| 03 | Ponderada COM | 3 | 9,00 | Programação · Prof B |" in md


def test_notas_markdown_escapes_pipes_in_titles():
    md = render_notas(report([graded("A | B", type=21, weight=2, grade="8.00")]))
    assert "A \\| B" in md


def test_notas_markdown_hidden_notice():
    md = render_notas(report(notas_activities(), section(hide_grades=True)))
    assert "oculta as notas" in md
    assert "Prova do Módulo" not in md


def test_faltas_markdown_has_summary_and_period_table():
    md = render_faltas(report(faltas_activities()))
    assert md.startswith("# Faltas")
    assert "- **Faltas:** 10% (limite 20% — restam 10%)" in md
    assert "- **Períodos com falta:** 4 (8h) de 12 (24h) lançados" in md
    assert "- **Encontros com falta:** 2 de 4 lançados (5 no total)" in md
    assert "- **Encontros com abono:** 1" in md
    assert "| Data | Semana | Encontro | P1 | P2 | P3 | Abono |" in md
    assert "| **Falta** | Presente | Presente |" in md
    assert "Atestado médico — chamado 42" in md


def test_faltas_markdown_hidden_notice():
    md = render_faltas(report(faltas_activities(), section(hide_attendance=True)))
    assert "oculta a frequência" in md
    assert "Aula perdida" not in md


# ── Dashboard ────────────────────────────────────────────────────────────

def _embedded_data(html: str) -> dict:
    marker = '<script id="data" type="application/json">'
    start = html.index(marker) + len(marker)
    return json.loads(html[start:html.index("</script>", start)])


def test_dashboard_has_notas_and_faltas_tabs_and_exports(tmp_path):
    activities = notas_activities() + faltas_activities()
    path = write_html_dashboard(activities, section(), {}, tmp_path, student_status=STATUS)
    html = path.read_text(encoding="utf-8")
    assert 'data-view="notas"' in html and 'data-view="faltas"' in html
    assert 'id="view-notas"' in html and 'id="view-faltas"' in html
    assert 'id="export-notas"' in html and 'id="export-faltas"' in html
    data = _embedded_data(html)
    assert data["notas"]["summary"]["doneEvaluationResult"] == 7.5
    assert data["faltas"]["summary"]["missedPeriods"] == 4
    assert data["exports"]["notas"].startswith("# Notas")
    assert data["exports"]["faltas"].startswith("# Faltas")


def test_dashboard_api_text_cannot_break_out_of_data_script(tmp_path):
    activities = [graded("</script><img src=x onerror=alert(1)>", type=21, weight=2, grade="8.00")]
    html = write_html_dashboard(activities, section(), {}, tmp_path, student_status=STATUS).read_text(encoding="utf-8")
    assert "</script><img" not in html
    assert _embedded_data(html)["notas"]["groups"][0]["items"][0]["title"].startswith("</script>")


def test_dashboard_without_student_status_still_renders(tmp_path):
    html = write_html_dashboard(notas_activities(), section(), {}, tmp_path).read_text(encoding="utf-8")
    data = _embedded_data(html)
    assert data["notas"]["summary"]["evaluationResult"] is None
    assert data["faltas"]["summary"]["absencesPercentage"] is None


# ── Robustez: DATA gerado por um Python anterior às abas novas ───────────

def _render_without_notas_faltas(tmp_path):
    """Simulates a long-running `adalove serve` whose in-memory Python
    predates Notas/Faltas while the template/script come fresh from disk."""
    from adalove.writers.html import _build_data, _render_template

    activities = [
        encontro("Aula de grafos", (10, 10, 10), date="2026-05-05T11:00:00.000Z"),
        graded("Artefato 1", type=21, weight=2, grade="6.00"),
    ]
    data = _build_data(activities, section(), {"Prof A": "Programação"})
    for key in ("notas", "faltas"):
        del data[key]
        del data["exports"][key]
    path = tmp_path / "dashboard.html"
    path.write_text(_render_template(json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    return path


def test_old_data_without_notas_faltas_keeps_other_tabs_working(tmp_path):
    sync_api = pytest.importorskip("playwright.sync_api")
    path = _render_without_notas_faltas(tmp_path)

    with sync_api.sync_playwright() as p:
        try:
            browser = p.chromium.launch()
        except Exception as e:  # browser binaries not installed
            pytest.skip(f"Chromium indisponível: {e}")
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(path.as_uri())

        assert errors == []
        # Calendário (the default tab) rendered its sprints.
        assert page.locator("#sprints .sprint-card").count() == 1
        page.click('.tab[data-view="projeto"]')
        assert page.locator("#projeto-content .content-card").count() == 1
        page.click('.tab[data-view="turma"]')
        assert page.locator("#turma-caption").inner_text() == "T1"

        for tab in ("notas", "faltas"):
            page.click(f'.tab[data-view="{tab}"]')
            assert "Dados indisponíveis" in page.locator(f"#view-{tab}").inner_text()
            assert page.locator(f"#export-{tab}").is_disabled()
        assert errors == []
        browser.close()
