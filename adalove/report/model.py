"""Activities → structured report data (plain dicts/lists, JSON-ready).

No presentation here: the dashboard (writers/html.py) and the Markdown
exports (report/markdown.py) both render from these structures, so the
rules for what goes in each section live in exactly one place.
"""

from collections import defaultdict
from datetime import date

from adalove.config.subjects import AXIS_TO_SUBJECT
from adalove.filters.activity import (
    ENCONTRO_LABELS,
    get_autoestudos,
    get_encontros,
    get_ponderadas,
    get_project_artifacts,
    sprint_number,
)
from adalove.models.activity import Activity
from adalove.models.section_info import SectionInfo
from adalove.models.student_status import MAX_ABSENCE, StudentStatus
from adalove.report.projection import (
    ASSUMED_GROUPS,
    DEFAULT_SETTINGS,
    PARTICIPATION_MULTIPLIERS,
    absence_budget,
    notas_metrics,
    project_grades,
)
from adalove.report.common import (
    INSTRUCAO_LABEL,
    NAO_PRESENTE,
    PROVA_WEEKS,
    UNKNOWN_TURMA,
    format_date,
    is_book_ref,
    is_excluded_url,
    resolve_subjects,
    short_projeto_title,
)

# Adalove's "Autoestudo" card category — see filters/activity.py.
_AUTOESTUDO_TYPE = 11
# Project artifact cards — see filters/activity.py.
_PROJECT_ARTIFACT_TYPE = 21

# attendanceN codes on encontro cards.
_PRESENTE = 10
_FALTA = 0


def build_resumo(
    activities: list[Activity],
    encontros: list[Activity],
    ponderadas: list[Activity],
    artifacts: list[Activity],
    subjects_by_teacher: dict[str, str],
) -> list[dict]:
    """One entry per week of the module — including weeks with nothing in
    them: which disciplines have a ponderada, how that week's aulas de
    instrução split across disciplines (in the order they were taught), and
    how many project artifacts are due."""
    ponderadas_by_week: dict[int, list[Activity]] = defaultdict(list)
    for a in ponderadas:
        ponderadas_by_week[a.folder_number].append(a)

    instrucao_by_week: dict[int, list[Activity]] = defaultdict(list)
    for a in encontros:
        if ENCONTRO_LABELS.get(a.type) == INSTRUCAO_LABEL:
            instrucao_by_week[a.folder_number].append(a)

    artifacts_by_week: dict[int, list[Activity]] = defaultdict(list)
    for a in artifacts:
        artifacts_by_week[a.folder_number].append(a)

    weeks = []
    for w in sorted({a.folder_number for a in activities}):
        ponderadas_subjects = sorted({
            subjects_by_teacher.get(a.professor_name, "") or a.professor_name
            for a in ponderadas_by_week.get(w, [])
        })

        counts: dict[str, int] = defaultdict(int)
        first_seen: dict[str, str] = {}
        for a in sorted(instrucao_by_week.get(w, []), key=lambda a: a.date):
            subject = subjects_by_teacher.get(a.professor_name, "") or a.professor_name
            counts[subject] += 1
            first_seen.setdefault(subject, a.date)
        total = sum(counts.values())
        composicao = (
            [{"subject": s, "fraction": counts[s] / total} for s in sorted(counts, key=lambda s: first_seen[s])]
            if total
            else []
        )

        weeks.append({
            "week": w,
            "ponderadasSubjects": ponderadas_subjects,
            "composicao": composicao,
            "artifactCount": len(artifacts_by_week.get(w, [])),
        })
    return weeks


def _autoestudos_by_encontro(activities: list[Activity]) -> dict[int, dict[str, list[dict]]]:
    """Attach each ungraded autoestudo to the encontro right before it in the
    week's card order (Adalove's `sort`), split into web links and books.
    Keyed by id() of the encontro Activity."""
    attached: dict[int, dict[str, list[dict]]] = defaultdict(lambda: {"autoestudos": [], "books": []})
    by_week: dict[int, list[Activity]] = defaultdict(list)
    for a in activities:
        by_week[a.folder_number].append(a)

    for week_acts in by_week.values():
        current: Activity | None = None
        for a in sorted(week_acts, key=lambda a: getattr(a, "sort", 0) or 0):
            if a.type in ENCONTRO_LABELS:
                current = a
            elif a.type == _AUTOESTUDO_TYPE and a.grade_weight <= 0 and current is not None:
                item = {"title": a.caption.strip(), "url": a.url.strip()}
                attached[id(current)]["books" if is_book_ref(a.url) else "autoestudos"].append(item)
    return attached


def build_sprints(
    encontros: list[Activity],
    ponderadas: list[Activity],
    subjects_by_teacher: dict[str, str],
    activities: list[Activity] | None = None,
) -> list[dict]:
    """The calendar grouped by sprint: each encontro (with its autoestudos)
    and the sprint's ponderadas."""
    attached = _autoestudos_by_encontro(activities) if activities else defaultdict(
        lambda: {"autoestudos": [], "books": []}
    )

    encontros_by_sprint: dict[int, list[Activity]] = defaultdict(list)
    for a in encontros:
        encontros_by_sprint[sprint_number(a.folder_number)].append(a)

    ponderadas_by_sprint: dict[int, list[Activity]] = defaultdict(list)
    for a in ponderadas:
        ponderadas_by_sprint[sprint_number(a.folder_number)].append(a)

    sprints = []
    for sprint in sorted(set(encontros_by_sprint) | set(ponderadas_by_sprint)):
        items = []
        for a in encontros_by_sprint.get(sprint, []):
            extras = attached[id(a)]
            if ENCONTRO_LABELS.get(a.type, "") == INSTRUCAO_LABEL:
                # "Instrução" shows its discipline; "Projeto" meetings aren't
                # tied to one, so they get a condensed title and no label.
                subject = subjects_by_teacher.get(a.professor_name, "")
                subject_field, label, title = subject or None, subject or INSTRUCAO_LABEL, a.caption.strip()
            else:
                subject_field, label, title = None, None, short_projeto_title(a.caption)
            items.append({
                "date": format_date(a.date),
                "week": a.folder_number,
                "subject": subject_field,
                "label": label,
                "title": title,
                "autoestudos": extras["autoestudos"],
                "books": extras["books"],
            })

        sprint_ponderadas = [
            {
                "subject": subjects_by_teacher.get(a.professor_name, "") or a.professor_name,
                "weight": a.grade_weight,
                "week": a.folder_number,
                "title": a.caption.strip(),
            }
            for a in ponderadas_by_sprint.get(sprint, [])
        ]
        sprints.append({"number": sprint, "encontros": items, "ponderadas": sprint_ponderadas})
    return sprints


def build_projeto(artifacts: list[Activity]) -> list[dict]:
    """Project deliverables grouped by the (even) week they're due."""
    grouped: dict[int, list[Activity]] = defaultdict(list)
    for a in artifacts:
        grouped[a.folder_number].append(a)
    return [
        {
            "sprint": sprint_number(week_num),
            "week": week_num,
            "artifacts": [
                {"caption": a.caption.strip(), "descriptionMarkdown": a.description_markdown}
                for a in acts
            ],
        }
        for week_num, acts in sorted(grouped.items())
    ]


def build_prova(activities: list[Activity], teacher_subjects: dict[str, str]) -> list[dict]:
    """Exam material per discipline: instruction titles by sprint, ungraded
    autoestudo titles, and links (web vs books), de-duplicated in order.

    Only trusts the *saved* teacher mapping: an unmapped teacher is left out
    rather than guessed into the wrong discipline's study material."""
    by_subject: dict[str, list[Activity]] = defaultdict(list)
    for a in activities:
        subject = teacher_subjects.get(a.professor_name, "")
        if subject and subject != NAO_PRESENTE:
            by_subject[subject].append(a)

    subjects = []
    for subject, acts in sorted(by_subject.items()):
        instrucoes_by_sprint: dict[int, list[str]] = defaultdict(list)
        for a in acts:
            if a.caption and ENCONTRO_LABELS.get(a.type) == INSTRUCAO_LABEL:
                titles = instrucoes_by_sprint[sprint_number(a.folder_number)]
                if a.caption not in titles:
                    titles.append(a.caption)

        usable = [a.url for a in acts if a.url and not is_excluded_url(a.url)]
        subjects.append({
            "name": subject,
            "professors": sorted({a.professor_name for a in acts if a.professor_name}),
            "instrucoesBySprint": [
                {"sprint": s, "titles": titles} for s, titles in sorted(instrucoes_by_sprint.items())
            ],
            "autoestudo": list(dict.fromkeys(a.caption for a in get_autoestudos(acts) if a.caption)),
            "links": list(dict.fromkeys(u for u in usable if not is_book_ref(u))),
            "books": list(dict.fromkeys(u for u in usable if is_book_ref(u))),
        })
    return subjects


def build_turma_disciplinas(activities: list[Activity], teacher_subjects: dict[str, str]) -> list[dict]:
    """Discipline → professor(s) over the whole module (not just Prova's
    8 weeks) — this is about the module's structure, not exam scope."""
    by_subject: dict[str, set[str]] = defaultdict(set)
    for a in activities:
        subject = teacher_subjects.get(a.professor_name, "")
        if subject and subject != NAO_PRESENTE and a.professor_name:
            by_subject[subject].add(a.professor_name)
    return [{"subject": s, "professors": sorted(p)} for s, p in sorted(by_subject.items())]


def build_ponderadas(ponderadas: list[Activity], subjects_by_teacher: dict[str, str]) -> list[dict]:
    """Graded deliverables grouped by week."""
    grouped: dict[int, list[Activity]] = defaultdict(list)
    for a in ponderadas:
        grouped[a.folder_number].append(a)
    return [
        {
            "week": week_num,
            "items": [
                {
                    "caption": a.caption.strip(),
                    "professor": a.professor_name,
                    "subject": subjects_by_teacher.get(a.professor_name, "") or None,
                    "weight": a.grade_weight,
                    "avaliacaoMarkdown": a.avaliacao_markdown,
                }
                for a in acts
            ],
        }
        for week_num, acts in sorted(grouped.items())
    ]


# ── Notas ────────────────────────────────────────────────────────────────

# Graded activities split by what kind of card they are. The Prova do
# Módulo is an encontro card (type 1) with a weight — in real data it is the
# only weighted encontro (2026-2B-T17: "Prova do Módulo", 20 of 100 points),
# so "prova" is what the Notas projection solves for. Everything weighted that
# doesn't fit the known kinds lands in "outras" instead of being dropped.
_NOTAS_GROUPS = (
    ("prova", "Prova"),
    ("projeto", "Artefatos de projeto"),
    ("ponderadas", "Ponderadas"),
    ("outras", "Outras avaliações"),
)


def _notas_group(a: Activity) -> str:
    if a.type in ENCONTRO_LABELS:
        return "prova"
    if a.type == _PROJECT_ARTIFACT_TYPE:
        return "projeto"
    if a.type == _AUTOESTUDO_TYPE:
        return "ponderadas"
    return "outras"


def _weighted_average(acts: list[Activity]) -> float | None:
    """Σ peso × nota / Σ peso over what's already graded — the same rule the
    API's doneEvaluationResult follows over the whole module."""
    graded = [a for a in acts if a.has_grade]
    weight = sum(a.grade_weight for a in graded)
    if not weight:
        return None
    return round(sum(a.grade_weight * a.grade_result for a in graded) / weight, 2)


def _notas_counts(acts: list[Activity]) -> dict:
    graded = [a for a in acts if a.has_grade]
    return {
        "gradedCount": len(graded),
        "totalCount": len(acts),
        "gradedWeight": sum(a.grade_weight for a in graded),
        "totalWeight": sum(a.grade_weight for a in acts),
        "average": _weighted_average(acts),
    }


def _notas_item_ids(acts: list[Activity]) -> list[str]:
    """A stable id per graded activity, so the dashboard can remember a
    locally edited grade across reloads: the API's studentActivityUuid, or —
    if it ever comes empty — semana + título. Repeats get a "#n" suffix, so
    ids stay unique."""
    seen: dict[str, int] = defaultdict(int)
    ids = []
    for a in acts:
        base = a.uuid or f"s{a.folder_number:02d}:{a.caption.strip()}"
        seen[base] += 1
        ids.append(base if seen[base] == 1 else f"{base}#{seen[base]}")
    return ids


def build_notas(
    activities: list[Activity],
    section: SectionInfo,
    subjects_by_teacher: dict[str, str],
    student_status: StudentStatus | None = None,
) -> dict:
    """Every graded (gradeWeight > 0) activity with its result, grouped by
    kind (Prova / projeto / ponderadas), plus the module-wide averages the
    API already computes. A turma that hides grades gets only the flag."""
    if section.hide_grades:
        return {"hidden": True, "summary": None, "groups": [], "projection": None}

    graded_acts = sorted(
        (a for a in activities if a.grade_weight > 0),
        key=lambda a: (a.folder_number, a.date, a.sort),
    )
    by_group: dict[str, list[Activity]] = defaultdict(list)
    for a in graded_acts:
        by_group[_notas_group(a)].append(a)
    item_ids = dict(zip(map(id, graded_acts), _notas_item_ids(graded_acts)))

    groups = []
    for key, label in _NOTAS_GROUPS:
        acts = by_group.get(key, [])
        if not acts:
            continue
        groups.append({
            "key": key,
            "label": label,
            **_notas_counts(acts),
            "items": [
                {
                    "id": item_ids[id(a)],
                    "title": a.caption.strip(),
                    "week": a.folder_number,
                    "date": format_date(a.date),
                    "weight": a.grade_weight,
                    "grade": a.grade_result if a.has_grade else None,
                    "axis": a.axis_caption or None,
                    # Same source as the Ponderadas tab (teacher → subject),
                    # with the card's own eixo as fallback.
                    "subject": (
                        subjects_by_teacher.get(a.professor_name, "")
                        or AXIS_TO_SUBJECT.get(a.axis_caption, "")
                        or None
                    ) if key == "ponderadas" else None,
                    "professor": a.professor_name or None,
                    "makeup": a.is_makeup_exam_grade,
                }
                for a in acts
            ],
        })

    summary = _notas_counts(graded_acts)
    summary.pop("average")
    summary["evaluationResult"] = student_status.evaluation_result if student_status else None
    summary["doneEvaluationResult"] = student_status.done_evaluation_result if student_status else None

    # "Total acumulado" (module points, 0..10) for the summary and for each
    # group, plus the group's share of the module weight — the cards of the
    # dashboard and the Markdown export read the same figures.
    metrics = notas_metrics([
        {"group": g["key"], "weight": i["weight"], "grade": i["grade"]} for g in groups for i in g["items"]
    ])
    by_key = {c["key"]: c for c in metrics["categories"]} if metrics else {}
    summary["accumulated"] = metrics["accumulated"] if metrics else None
    summary["accumulatedMax"] = metrics["accumulatedMax"] if metrics else None
    summary["currentAverage"] = metrics["average"] if metrics else None
    for g in groups:
        g["accumulated"] = by_key[g["key"]]["accumulated"] if g["key"] in by_key else None
        g["share"] = by_key[g["key"]]["share"] if g["key"] in by_key else None
    return {"hidden": False, "summary": summary, "groups": groups, "projection": _notas_projection(groups)}


def _notas_projection(groups: list[dict]) -> dict | None:
    """What the dashboard's simulator needs besides the groups' items: the
    default settings, the participação multipliers, and the result with the
    defaults (also used by the Markdown export)."""
    items = [
        {"group": g["key"], "weight": i["weight"], "grade": i["grade"]}
        for g in groups
        for i in g["items"]
    ]
    result = project_grades(items, DEFAULT_SETTINGS)
    if result is None:
        return None
    return {
        "defaults": DEFAULT_SETTINGS,
        "participation": PARTICIPATION_MULTIPLIERS,
        # Only the categories this turma actually has get an assumed-grade input.
        "assumedGroups": [g["key"] for g in groups if g["key"] in ASSUMED_GROUPS],
        "result": result,
    }


# ── Faltas ───────────────────────────────────────────────────────────────

def _attendance_status(code: int) -> str:
    if code == _PRESENTE:
        return "presente"
    if code == _FALTA:
        return "falta"
    if code < 0:
        return "pendente"
    # Not seen in real data; kept visible instead of guessing a meaning.
    return "outro"


def _allowance(a: Activity) -> dict | None:
    if not a.has_absence_allowance:
        return None
    return {
        "type": a.absence_allowance_type_name or a.absence_allowance_type or None,
        "reason": a.absence_allowance_reason or None,
        "period": a.absence_period or None,
        "ticket": a.ticket_number or None,
    }


def build_faltas(
    activities: list[Activity],
    section: SectionInfo,
    subjects_by_teacher: dict[str, str],
    student_status: StudentStatus | None = None,
) -> dict:
    """Attendance per encontro and period (attendance1..3 × sectionHours),
    by date, plus the API's absence percentage against the 20% limit. A
    turma that hides attendance gets only the flag."""
    if section.hide_attendance:
        return {"hidden": True, "summary": None, "encontros": [], "budget": None}

    hours = list(section.period_hours)
    # Periods with 0h don't exist in this turma — unless no hours came at
    # all, in which case every period is shown (without hours).
    periods_used = [i for i, h in enumerate(hours) if h > 0] or [0, 1, 2]

    encontros = []
    for a in sorted(get_encontros(activities), key=lambda a: a.date):
        periods = [
            {"index": i + 1, "status": _attendance_status(a.attendance[i]), "code": a.attendance[i], "hours": hours[i]}
            for i in periods_used
        ]
        missed = [p for p in periods if p["status"] == "falta"]
        if ENCONTRO_LABELS.get(a.type) == INSTRUCAO_LABEL:
            subject = subjects_by_teacher.get(a.professor_name, "") or None
            label, title = subject or INSTRUCAO_LABEL, a.caption.strip()
        else:
            subject, label, title = None, ENCONTRO_LABELS.get(a.type, ""), short_projeto_title(a.caption)
        encontros.append({
            "date": format_date(a.date),
            "week": a.folder_number,
            "subject": subject,
            "label": label,
            "title": title,
            "professor": a.professor_name or None,
            "periods": periods,
            "missedPeriods": len(missed),
            "missedHours": sum(p["hours"] for p in missed),
            "launched": any(p["status"] != "pendente" for p in periods),
            "allowance": _allowance(a),
        })

    all_periods = [p for e in encontros for p in e["periods"]]
    launched = [p for p in all_periods if p["status"] != "pendente"]
    pct = student_status.absences_percentage if student_status else None
    summary = {
        "absencesPercentage": pct,
        "limit": MAX_ABSENCE,
        "remaining": max(0.0, MAX_ABSENCE - pct) if pct is not None else None,
        "missedPeriods": sum(e["missedPeriods"] for e in encontros),
        "missedHours": sum(e["missedHours"] for e in encontros),
        "launchedPeriods": len(launched),
        "launchedHours": sum(p["hours"] for p in launched),
        "encontrosComFalta": sum(1 for e in encontros if e["missedPeriods"]),
        "encontrosLancados": sum(1 for e in encontros if e["launched"]),
        "totalEncontros": len(encontros),
        "encontrosComAbono": sum(1 for e in encontros if e["allowance"]),
        "hasHours": any(h > 0 for h in hours),
    }
    # Missing a whole encontro = every period this turma uses.
    full_day = sum(hours[i] for i in periods_used) if summary["hasHours"] else len(periods_used)
    budget = absence_budget(encontros, summary["hasHours"], MAX_ABSENCE, pct, full_day)
    return {"hidden": False, "summary": summary, "encontros": encontros, "budget": budget}


def build_report(
    activities: list[Activity],
    section: SectionInfo,
    teacher_subjects: dict[str, str],
    today: date | None = None,
    student_status: StudentStatus | None = None,
) -> dict:
    """Every section of the module report, ready to render. Without a
    student_status, Notas/Faltas still list activities but their API-side
    figures (médias, percentual de faltas) come out as None."""
    encontros = get_encontros(activities)
    ponderadas = get_ponderadas(activities)
    artifacts = get_project_artifacts(activities)
    subjects_by_teacher = resolve_subjects(activities, teacher_subjects)

    return {
        "turma": section.section_caption or UNKNOWN_TURMA,
        "generatedAt": (today or date.today()).isoformat(),
        "turmaInfo": {
            "caption": section.section_caption,
            "moduloCaption": section.project_caption,
            "moduloDescricao": section.project_description,
            "orientador": section.advisor_name,
            "grupo": section.group_caption,
            "dataSessao": section.section_date,
            "disciplinas": build_turma_disciplinas(activities, teacher_subjects),
        },
        "resumo": build_resumo(activities, encontros, ponderadas, artifacts, subjects_by_teacher),
        "sprints": build_sprints(encontros, ponderadas, subjects_by_teacher, activities=activities),
        "projeto": build_projeto(artifacts),
        "prova": build_prova([a for a in activities if a.folder_number in PROVA_WEEKS], teacher_subjects),
        "ponderadas": build_ponderadas(ponderadas, subjects_by_teacher),
        "notas": build_notas(activities, section, subjects_by_teacher, student_status),
        "faltas": build_faltas(activities, section, subjects_by_teacher, student_status),
    }
