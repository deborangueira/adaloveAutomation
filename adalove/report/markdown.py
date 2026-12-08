"""Structured report data (report/model.py) → Markdown exports.

These are what each dashboard tab's "Exportar dados" button downloads; the
dashboard embeds them pre-rendered, so the format is defined (and tested)
only here.
"""

import math
from datetime import date

from adalove.config.subjects import SUBJECT_COLORS
from adalove.models.activity import Activity
from adalove.models.section_info import SectionInfo
from adalove.report.model import build_prova, build_report

_BAR_WIDTH = 10
_BLOCK = "█"


def _header(title: str, generated_at: str) -> list[str]:
    return [f"# {title}", f"> Gerado em: {generated_at}", "", "---", ""]


def _colored(label: str) -> str:
    color = SUBJECT_COLORS.get(label)
    return f'_<span style="color:{color}">{label}</span>_' if color else f"_{label}_"


def _blocks(subject: str, fraction: float) -> str:
    """Approximate on purpose (rounded block counts, no percentages) — a
    quick visual read of how the week's aulas split, not a measurement."""
    blocks = _BLOCK * max(1, round(fraction * _BAR_WIDTH))
    color = SUBJECT_COLORS.get(subject)
    return f'<span style="color:{color}">{blocks}</span>' if color else blocks


def render_calendario(report: dict) -> str:
    resumo = report["resumo"]
    headers = [""] + [f"Semana {w['week']:02d}" for w in resumo]
    lines = _header("Calendário", report["generatedAt"])
    lines += [
        "## Resumo do Módulo",
        "",
        "| " + " | ".join(headers) + " |",
        "|" + "|".join(["---"] * len(headers)) + "|",
        "| **Ponderadas** | " + " | ".join(", ".join(_colored(s) for s in w["ponderadasSubjects"]) for w in resumo) + " |",
        "| **Composição de aulas** | "
        + " | ".join("".join(_blocks(seg["subject"], seg["fraction"]) for seg in w["composicao"]) for w in resumo)
        + " |",
        "| **Artefatos** | " + " | ".join(str(w["artifactCount"]) if w["artifactCount"] else "" for w in resumo) + " |",
        "",
    ]

    for sprint in report["sprints"]:
        lines += [f"## Sprint {sprint['number']}", ""]
        for item in sprint["encontros"]:
            if item["label"]:
                lines.append(f"- **{item['date']}** — {_colored(item['label'])} — {item['title']}")
            else:
                lines.append(f"- **{item['date']}** — {item['title']}")
        lines.append("")
        if sprint["ponderadas"]:
            lines += ["**Ponderadas:**", ""]
            for p in sprint["ponderadas"]:
                lines.append(f"- {_colored(p['subject'])} — {p['weight']} pontos — Semana {p['week']:02d}")
            lines.append("")
    return "\n".join(lines)


def render_projeto(report: dict) -> str:
    lines = _header("Projeto", report["generatedAt"])
    for sprint in report["projeto"]:
        lines += [f"## Sprint {sprint['sprint']} (Semana {sprint['week']:02d})", ""]
        for a in sprint["artifacts"]:
            lines += [f"### {a['caption']}", ""]
            if a["descriptionMarkdown"]:
                lines += [a["descriptionMarkdown"], ""]
        lines += ["---", ""]
    return "\n".join(lines)


def _ponderada_cell(item: dict) -> str:
    """Everything lands in one table cell, so line breaks become <br> and
    pipes are escaped — either would otherwise break the table row."""
    parts = [f"**Título:** {item['caption']}"]
    if item["professor"]:
        parts.append(f"**Professor:** {item['professor']}")
    parts.append(f"**Peso:** {item['weight']} pontos")
    if item["avaliacaoMarkdown"]:
        parts.append(f"**Descrição:** {item['avaliacaoMarkdown']}")
    return "<br>".join(parts).replace("|", "\\|").replace("\n", "<br>")


def render_ponderadas(report: dict) -> str:
    lines = _header("Ponderadas", report["generatedAt"])
    for week in report["ponderadas"]:
        lines += [f"## Semana {week['week']:02d}", "", "| Ponderadas |", "|---|"]
        lines += [f"| {_ponderada_cell(item)} |" for item in week["items"]]
        lines.append("")
    return "\n".join(lines)


def render_prova_subject(subject: dict, generated_at: str) -> str:
    lines = [f"# {subject['name']}", "", f"> Gerado em: {generated_at}"]
    if subject["professors"]:
        lines.append(f"> Professor: {', '.join(subject['professors'])}")
    lines.append("")
    if subject["instrucoesBySprint"]:
        lines += ["## Instruções", ""]
        for s in subject["instrucoesBySprint"]:
            lines += [f"### Sprint {s['sprint']}", ""]
            lines += [f"- {t}" for t in s["titles"]]
            lines.append("")
    if subject["autoestudo"]:
        lines += ["## Autoestudo", ""]
        lines += [f"- {t}" for t in subject["autoestudo"]]
        lines.append("")
    if subject["links"]:
        lines += ["## Links", "", *subject["links"], ""]
    if subject["books"]:
        lines += ["## Referências a livros", "", *subject["books"], ""]
    return "\n".join(lines)


def prova_slug(name: str) -> str:
    """File-name slug for a discipline ("Programação" → "programação")."""
    return name.lower().replace(" ", "-")


def format_number(value: float | None, decimals: int = 2) -> str:
    """pt-BR decimal comma; "—" for a value the API didn't send."""
    if value is None:
        return "—"
    return f"{value:.{decimals}f}".replace(".", ",")


def format_percent(fraction: float | None) -> str:
    if fraction is None:
        return "—"
    return f"{fraction * 100:.1f}".rstrip("0").rstrip(".").replace(".", ",") + "%"


def format_hours(hours: float) -> str:
    return f"{hours:g}".replace(".", ",") + "h"


def _cell(text: str) -> str:
    return (text or "").replace("|", "\\|").replace("\n", " ")


NOTAS_HIDDEN = "Esta turma oculta as notas na Adalove."
FALTAS_HIDDEN = "Esta turma oculta a frequência na Adalove."

_PERIOD_LABELS = {"presente": "Presente", "falta": "**Falta**", "pendente": "—"}


def render_notas(report: dict) -> str:
    notas = report["notas"]
    lines = _header("Notas", report["generatedAt"])
    if notas["hidden"]:
        return "\n".join(lines + [f"> {NOTAS_HIDDEN}", ""])

    s = notas["summary"]
    lines += [
        "## Resumo",
        "",
    ]
    if s.get("accumulated") is not None:
        lines += [
            f"- **Total acumulado:** {format_number(s['accumulated'])} de "
            f"{format_number(s['accumulatedMax'])} possíveis no que já foi avaliado "
            "(pontos do módulo, escala 0–10)",
            f"- **Média até o momento:** {format_number(s['currentAverage'])}",
        ]
    lines += [
        f"- **Média parcial (sobre o módulo inteiro):** {format_number(s['evaluationResult'])}",
        f"- **Média do que já foi avaliado:** {format_number(s['doneEvaluationResult'])}",
        f"- **Atividades avaliadas:** {s['gradedCount']} de {s['totalCount']}",
        f"- **Peso avaliado:** {s['gradedWeight']} de {s['totalWeight']} pontos",
        "",
    ]
    lines += _projection_lines(notas.get("projection"))
    for group in notas["groups"]:
        lines += [
            f"## {group['label']}",
            "",
            f"> {group['gradedCount']} de {group['totalCount']} avaliadas · "
            f"{group['gradedWeight']} de {group['totalWeight']} pontos · "
            f"média do avaliado: {format_number(group['average'])}"
            + (
                f" · acumulado: {format_number(group['accumulated'])} "
                f"({format_percent(group['share'])} do módulo)"
                if group.get("accumulated") is not None else ""
            ),
            "",
            "| Semana | Atividade | Peso | Nota | Professor / eixo |",
            "|---|---|---|---|---|",
        ]
        for item in group["items"]:
            grade = format_number(item["grade"]) if item["grade"] is not None else "Pendente"
            if item["makeup"]:
                grade += " (substitutiva)"
            who = " · ".join(x for x in (item["subject"] or item["axis"], item["professor"]) if x)
            lines.append(
                f"| {item['week']:02d} | {_cell(item['title'])} | {item['weight']} | {grade} | {_cell(who)} |"
            )
        lines.append("")
    return "\n".join(lines)


EXAM_STATUS_LABELS = {
    "folga": "folga: a meta já está garantida",
    "alcancavel": "alcançável",
    "exigente": "exigente",
    "impossivel": "impossível: nem 10 na prova alcança a meta",
}


def _projection_lines(projection: dict | None) -> list[str]:
    """The simulator's result with its default settings (the dashboard lets
    the user change them; the export can't)."""
    if not projection:
        return []
    r, d = projection["result"], projection["defaults"]
    lines = [
        "## Projeção",
        "",
        f"> Valores padrão: meta {format_number(d['target'], 1)}, participação {d['participation']} "
        f"(×{format_number(r['multiplier'])}), itens sem nota com a média até o momento "
        f"(ou {format_number(d['assumed']['outras'], 1)} se ainda não houver nota). "
        "No dashboard dá para ajustar tudo isso no simulador.",
        "",
        f"- **Média até o momento:** {format_number(r['currentAverage'])}",
        f"- **Meta efetiva (meta ÷ participação):** {format_number(r['effectiveTarget'])}",
    ]
    if r["examDone"]:
        lines.append("- **Prova:** já tem nota — a média abaixo usa a nota real")
    elif r["hasExam"]:
        lines.append(
            f"- **Nota necessária na prova:** {format_number(r['required'])} "
            f"({EXAM_STATUS_LABELS[r['status']]})"
        )
    else:
        lines.append("- **Prova:** nenhuma prova com peso neste módulo")
    lines += [
        f"- **Média final projetada:** {format_number(r['projectedFinal'])}",
        f"- **Com participação {d['participation']}:** {format_number(r['projectedWithParticipation'])}",
        "",
    ]
    return lines


def _budget_lines(budget: dict | None, has_hours: bool, limit: float) -> list[str]:
    if not budget:
        return []
    lines = ["## Faltas restantes", ""]
    if budget["unit"] == "chamadas":
        w = budget["weight"]
        each = f" de {format_hours(w)}" if has_hours else ""
        lines += [
            f"- **Restam:** {budget['remainingCalls']} chamadas{each} "
            f"(máximo {budget['maxAllowedCalls']}, já faltou {budget['missedCalls']:g})",
        ]
    else:
        alternatives = " **ou** ".join(
            f"{x['calls']} chamadas de {format_hours(x['weight'])}" for x in budget["remainingByWeight"]
        )
        lines += [
            f"- **Restam:** {format_hours(budget['remainingHours'])} "
            f"(máximo {format_hours(budget['maxAllowedHours'])}, já faltou {format_hours(budget['missedHours'])})",
            f"- **Em chamadas:** {alternatives}",
        ]
    if budget.get("remainingFullDays") is not None:
        day = format_hours(budget["fullDayHours"]) if has_hours else f"{budget['fullDayHours']:g} chamadas"
        lines.append(f"- **Dias completos:** {full_days_text(budget['remainingFullDays'])} (encontro inteiro = {day})")
    total = format_hours(budget["totalHours"]) if has_hours else f"{budget['totalHours']:g} chamadas"
    lines.append(f"- **Base:** {format_percent(limit)} de {total} — todas as chamadas do módulo, inclusive as ainda não lançadas")
    if budget["missedWithAllowanceHours"]:
        extra = budget["remainingIfAllowanceExcused"]
        lines.append(
            f"- **Abono:** {_amount(budget['missedWithAllowanceHours'], budget, has_hours)} de falta em encontros com "
            f"abono contam acima; se o abono retirar essas faltas, restariam {_amount(extra, budget, has_hours)}"
        )
    if budget["divergent"]:
        lines.append(
            f"- **Atenção:** pelas chamadas, as faltas somam {format_percent(budget['localPercentage'])}, "
            f"mas a Adalove informa {format_percent(budget['apiPercentage'])}. "
            "O cálculo acima usa as chamadas; confira na Adalove."
        )
    lines.append("")
    return lines


def full_days_text(n: int) -> str:
    """"4 dias completos" / "1 dia completo" / "nenhum dia completo"."""
    if n <= 0:
        return "nenhum dia completo"
    return "1 dia completo" if n == 1 else f"{n} dias completos"


def _amount(hours: float, budget: dict, has_hours: bool) -> str:
    if budget["unit"] == "chamadas":
        # Rounds down: half a chamada can't be missed.
        calls = math.floor(hours / budget["weight"] + 1e-9)
        return f"{calls} chamada" + ("" if calls == 1 else "s")
    return format_hours(hours)


def _allowance_text(allowance: dict | None) -> str:
    if not allowance:
        return ""
    parts = [allowance["type"] or "Abono"]
    if allowance["period"]:
        parts.append(f"período: {allowance['period']}")
    if allowance["reason"]:
        parts.append(allowance["reason"])
    if allowance["ticket"]:
        parts.append(f"chamado {allowance['ticket']}")
    return " — ".join(parts)


def render_faltas(report: dict) -> str:
    faltas = report["faltas"]
    lines = _header("Faltas", report["generatedAt"])
    if faltas["hidden"]:
        return "\n".join(lines + [f"> {FALTAS_HIDDEN}", ""])

    s = faltas["summary"]
    remaining = f" — restam {format_percent(s['remaining'])}" if s["remaining"] is not None else ""
    missed = f"{s['missedPeriods']}"
    launched = f"{s['launchedPeriods']}"
    if s["hasHours"]:
        missed += f" ({format_hours(s['missedHours'])})"
        launched += f" ({format_hours(s['launchedHours'])})"
    lines += [
        "## Resumo",
        "",
        f"- **Faltas:** {format_percent(s['absencesPercentage'])} (limite {format_percent(s['limit'])}{remaining})",
        f"- **Períodos com falta:** {missed} de {launched} lançados",
        f"- **Encontros com falta:** {s['encontrosComFalta']} de {s['encontrosLancados']} lançados "
        f"({s['totalEncontros']} no total)",
    ]
    if s["encontrosComAbono"]:
        lines.append(f"- **Encontros com abono:** {s['encontrosComAbono']}")
    lines.append("")
    lines += _budget_lines(faltas.get("budget"), s["hasHours"], s["limit"])

    if not faltas["encontros"]:
        return "\n".join(lines)

    period_count = len(faltas["encontros"][0]["periods"])
    headers = ["Data", "Semana", "Encontro"] + [f"P{i + 1}" for i in range(period_count)] + ["Abono"]
    lines += ["## Encontros", "", "| " + " | ".join(headers) + " |", "|" + "|".join(["---"] * len(headers)) + "|"]
    for e in faltas["encontros"]:
        title = f"{e['label']} — {e['title']}" if e["label"] and e["label"] != e["title"] else e["title"]
        cells = [e["date"], f"{e['week']:02d}", _cell(title)]
        cells += [_PERIOD_LABELS.get(p["status"], f"Registro {p['code']}") for p in e["periods"]]
        cells.append(_cell(_allowance_text(e["allowance"])))
        lines.append("| " + " | ".join(cells) + " |")
    lines.append("")
    return "\n".join(lines)


def render_exports(report: dict) -> dict:
    """Every tab's Markdown export, keyed the way the dashboard looks them up."""
    return {
        "calendario": render_calendario(report),
        "projeto": render_projeto(report),
        "ponderadas": render_ponderadas(report),
        "notas": render_notas(report),
        "faltas": render_faltas(report),
        "prova": {s["name"]: render_prova_subject(s, report["generatedAt"]) for s in report["prova"]},
    }


# ── Convenience entry points (activities in, Markdown out) ──────────────────

def _report(activities: list[Activity], teacher_subjects: dict[str, str]) -> dict:
    return build_report(activities, SectionInfo("", "", "", "", "", ""), teacher_subjects)


def calendario_md(activities: list[Activity], teacher_subjects: dict[str, str]) -> str:
    return render_calendario(_report(activities, teacher_subjects))


def projeto_md(activities: list[Activity]) -> str:
    return render_projeto(_report(activities, {}))


def ponderadas_md(activities: list[Activity], teacher_subjects: dict[str, str] | None = None) -> str:
    return render_ponderadas(_report(activities, teacher_subjects or {}))


def prova_md(activities: list[Activity], teacher_subjects: dict[str, str]) -> dict[str, str]:
    """Discipline → Markdown, over every activity given (callers decide the
    week scope; the dashboard uses the first 8 weeks)."""
    generated_at = date.today().isoformat()
    return {s["name"]: render_prova_subject(s, generated_at) for s in build_prova(activities, teacher_subjects)}
