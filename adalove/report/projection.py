"""Pure formulas behind the Notas projection/simulator and the Faltas
"faltas restantes" budget.

Inspired by the open-source gradesinteli
(https://github.com/henriquegpb/gradesinteli) — reimplemented here, on top
of the data this CLI already fetches from the Adalove API. The grade
projection is mirrored in html_assets/script.js (projectGrades) so the
dashboard's simulator can recompute live; tests/test_projection.py keeps the
two in sync.

Scale: Adalove's gradeWeight values add up to the module's total (100 in
real data) and gradeResult is 0..10. Every average here is therefore
Σ peso × nota / Σ peso — dividing by the total weight instead of assuming it
is 1, 10 or 100 — which keeps meta, médias and nota da prova all in 0..10,
the same scale as StudentStatus.evaluationResult.
"""

import math

# ── Notas ────────────────────────────────────────────────────────────────

# Participação (A–E) multiplies the final grade, so the base average needed
# is meta / multiplicador.
PARTICIPATION_MULTIPLIERS = {"A": 1.05, "B": 1.00, "C": 0.95, "D": 0.90, "E": 0.85}

# Groups whose ungraded items take an assumed grade in "por categoria" mode;
# Prova is never assumed — it's what the projection solves for.
ASSUMED_GROUPS = ("ponderadas", "projeto", "outras")

MODE_KEEP_AVERAGE = "manter"
MODE_BY_CATEGORY = "categoria"

DEFAULT_TARGET = 7.0
DEFAULT_ASSUMED_GRADE = 7.0
DEFAULT_SETTINGS = {
    "target": DEFAULT_TARGET,
    "participation": "B",
    "mode": MODE_KEEP_AVERAGE,
    "assumed": {g: DEFAULT_ASSUMED_GRADE for g in ASSUMED_GROUPS},
}

# Above this, the needed grade on the prova is flagged as "exigente".
_DEMANDING_GRADE = 7.0


def participation_multiplier(letter: str) -> float:
    return PARTICIPATION_MULTIPLIERS.get(letter, PARTICIPATION_MULTIPLIERS["B"])


def current_average(items: list[dict]) -> float | None:
    """Σ peso × nota / Σ peso over items that already have a grade."""
    graded = [i for i in items if i["grade"] is not None]
    weight = sum(i["weight"] for i in graded)
    if not weight:
        return None
    return sum(i["weight"] * i["grade"] for i in graded) / weight


def assumed_grade(group: str, settings: dict, average: float | None) -> float:
    """Grade used for an ungraded, non-prova item."""
    if settings["mode"] == MODE_BY_CATEGORY:
        return settings["assumed"].get(group, DEFAULT_ASSUMED_GRADE)
    return average if average is not None else DEFAULT_ASSUMED_GRADE


def exam_status(raw: float) -> str:
    if raw < 0:
        return "folga"
    if raw > 10:
        return "impossivel"
    if raw > _DEMANDING_GRADE:
        return "exigente"
    return "alcancavel"


def project_grades(items: list[dict], settings: dict | None = None) -> dict | None:
    """Nota necessária na prova + média final projetada.

    `items` are {"group", "weight", "grade"} (grade None = sem nota). Graded
    items keep their grade; ungraded ones outside the prova take the assumed
    grade; the ungraded prova weight takes whatever grade reaches the meta
    efetiva (meta / participação). None when there's no weight at all."""
    settings = settings or DEFAULT_SETTINGS
    total_weight = sum(i["weight"] for i in items)
    if total_weight <= 0:
        return None

    multiplier = participation_multiplier(settings["participation"])
    effective_target = settings["target"] / multiplier
    average = current_average(items)

    exam_weight = sum(i["weight"] for i in items if i["group"] == "prova")
    open_exam_weight = sum(i["weight"] for i in items if i["group"] == "prova" and i["grade"] is None)
    # Every point outside the still-open prova: real grade or assumed one.
    fixed_points = sum(
        i["weight"] * (i["grade"] if i["grade"] is not None else assumed_grade(i["group"], settings, average))
        for i in items
        if not (i["group"] == "prova" and i["grade"] is None)
    )

    required_raw = required = status = None
    if open_exam_weight > 0:
        required_raw = (effective_target * total_weight - fixed_points) / open_exam_weight
        required = min(10.0, max(0.0, required_raw))
        status = exam_status(required_raw)
        projected = (fixed_points + open_exam_weight * required) / total_weight
    else:
        projected = fixed_points / total_weight

    return {
        "totalWeight": total_weight,
        "examWeight": exam_weight,
        "hasExam": exam_weight > 0,
        "examDone": exam_weight > 0 and open_exam_weight == 0,
        "currentAverage": average,
        "multiplier": multiplier,
        "effectiveTarget": effective_target,
        "requiredRaw": required_raw,
        "required": required,
        "status": status,
        "projectedFinal": projected,
        "projectedWithParticipation": projected * multiplier,
    }


def notas_metrics(items: list[dict]) -> dict | None:
    """The Notas cards: module-wide and per-category "acumulado" and
    "até o momento", from {"group", "weight", "grade"} items.

    "Acumulado" is in module points on the 0..10 scale — Σ peso × nota ÷ peso
    total do módulo (the same figure as StudentStatus.evaluationResult) —
    and `accumulatedMax` is what those graded items could have given at most
    (10 × peso avaliado ÷ peso total). A category's acumulado uses the same
    module-wide denominator, so the categories add up to the total. "Até o
    momento" is Σ peso × nota ÷ Σ peso over what's graded. None without
    weight. Mirrored in html_assets/script.js (notasMetrics)."""
    total_weight = sum(i["weight"] for i in items)
    if total_weight <= 0:
        return None

    def stats(group_items: list[dict]) -> dict:
        graded = [i for i in group_items if i["grade"] is not None]
        graded_weight = sum(i["weight"] for i in graded)
        points = sum(i["weight"] * i["grade"] for i in graded)
        return {
            "totalWeight": sum(i["weight"] for i in group_items),
            "gradedWeight": graded_weight,
            "gradedCount": len(graded),
            "totalCount": len(group_items),
            "accumulated": points / total_weight,
            "average": points / graded_weight if graded_weight else None,
        }

    keys = list(dict.fromkeys(i["group"] for i in items))
    overall = stats(items)
    return {
        **overall,
        "accumulatedMax": 10 * overall["gradedWeight"] / total_weight,
        "categories": [
            {"key": k, **stats([i for i in items if i["group"] == k]),
             "share": sum(i["weight"] for i in items if i["group"] == k) / total_weight}
            for k in keys
        ],
    }


# ── Faltas ───────────────────────────────────────────────────────────────

def absence_budget(
    encontros: list[dict],
    has_hours: bool,
    limit: float,
    api_percentage: float | None = None,
    full_day_hours: float | None = None,
) -> dict:
    """Faltas restantes before the limit, from build_faltas' encontros.

    Every chamada of the module counts toward the total — launched or not —
    because that's the base of the API's absencesPercentage (checked against
    real data: missed hours / hours of every period of every encontro).
    Without hours, each chamada weighs 1.

    A full day is missing every chamada of one encontro: `full_day_hours` is
    the sum of the turma's period hours (the number of periods without
    hours); taken from the first encontro when not given."""
    slots = [
        (p["hours"] if has_hours else 1.0, p["status"], bool(e["allowance"]))
        for e in encontros
        for p in e["periods"]
    ]
    total = sum(w for w, _, _ in slots)
    max_allowed = math.floor(total * limit + 1e-9)
    missed = sum(w for w, s, _ in slots if s == "falta")
    missed_with_allowance = sum(w for w, s, a in slots if s == "falta" and a)
    remaining = max(0.0, max_allowed - missed)

    weights = sorted({w for w, _, _ in slots}, reverse=True)
    uniform = weights[0] if len(weights) == 1 else None
    by_weight = None if uniform else [{"weight": w, "calls": math.floor(remaining / w + 1e-9)} for w in weights]

    if full_day_hours is None and encontros:
        full_day_hours = sum(p["hours"] if has_hours else 1.0 for p in encontros[0]["periods"])
    full_days = math.floor(remaining / full_day_hours + 1e-9) if full_day_hours else None

    local_pct = missed / total if total else None
    # The API sends the percentage rounded to two decimals.
    divergent = (
        api_percentage is not None and local_pct is not None
        and abs(api_percentage - local_pct) > 0.005 + 1e-9
    )
    return {
        "unit": "chamadas" if uniform else "horas",
        "weight": uniform,
        "weights": weights,
        "totalHours": total,
        "maxAllowedHours": max_allowed,
        "missedHours": missed,
        "remainingHours": remaining,
        "remainingCalls": math.floor(remaining / uniform + 1e-9) if uniform else None,
        "maxAllowedCalls": math.floor(max_allowed / uniform + 1e-9) if uniform else None,
        "missedCalls": missed / uniform if uniform else None,
        "remainingByWeight": by_weight,
        "fullDayHours": full_day_hours or None,
        "remainingFullDays": full_days,
        "missedWithAllowanceHours": missed_with_allowance,
        "remainingIfAllowanceExcused": (
            max(0.0, max_allowed - (missed - missed_with_allowance)) if missed_with_allowance else None
        ),
        "localPercentage": local_pct,
        "apiPercentage": api_percentage,
        "divergent": divergent,
    }


def simulate_absences(
    budget: dict,
    used: int,
    weight: float | None = None,
    base_percentage: float | None = None,
) -> dict:
    """Faltas simulator: what is left after using `used` more check-ins.

    Each check-in is one chamada. With uniform weights it weighs the
    budget's `weight`; with mixed weights the student picks which weight the
    check-ins have (`weight`, one of budget["weights"]; the lightest by
    default). `used` is clamped to 0..the check-ins of that weight that
    still fit. The projected % adds the simulated hours over the module's
    total to `base_percentage` (the figure on the ruler: the API's when it
    sent one), falling back to the budget's own percentage."""
    weights = budget.get("weights") or []
    w = budget.get("weight") or (weight if weight in weights else (min(weights) if weights else None))
    remaining = budget.get("remainingHours") or 0.0
    max_calls = math.floor(remaining / w + 1e-9) if w else 0
    n = max(0, min(int(used), max_calls))
    used_hours = n * w if w else 0.0
    left = max(0.0, remaining - used_hours)
    full_day = budget.get("fullDayHours")
    base = base_percentage if base_percentage is not None else budget.get("localPercentage")
    total = budget.get("totalHours") or 0.0
    return {
        "weight": w,
        "used": n,
        "maxCalls": max_calls,
        "usedHours": used_hours,
        "remainingHours": left,
        "remainingCalls": math.floor(left / w + 1e-9) if w else 0,
        "remainingByWeight": (
            None if budget.get("weight")
            else [{"weight": x, "calls": math.floor(left / x + 1e-9)} for x in sorted(weights)]
        ),
        "remainingFullDays": math.floor(left / full_day + 1e-9) if full_day else None,
        "projectedPercentage": base + used_hours / total if base is not None and total else None,
    }
