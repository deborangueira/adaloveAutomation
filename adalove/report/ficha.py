"""Aba Ficha: reads a hand-saved snapshot of the "Ficha do aluno" page.

The Ficha is an external page (Google Apps Script) whose data sits in a
global `FICHA_PAYLOAD`. The student copies it from the browser console into
`ficha/payload.local.json` (see docs/ficha.md); nothing here talks to the
Ficha or to the Adalove. Updating is manual, so every result carries the
snapshot date for the tab to show.

Only the fields the dashboard draws are kept: the snapshot holds much more
personal data (grades, history) and none of it is embedded for nothing.
Every field name below was read from a real payload (2026-12-16); missing
or malformed fields come out as None instead of raising, so a payload from a
newer Ficha still renders what it can.
"""

import json
from pathlib import Path

from adalove.config.paths import FICHA_PAYLOAD_PATH, PROJECT_ROOT

FAIXAS = ("A", "B", "C", "D", "E")


def _dict(value) -> dict:
    return value if isinstance(value, dict) else {}


def _faixa(value) -> str | None:
    return value if value in FAIXAS else None


def _number(value) -> float | None:
    return value if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _text(value) -> str | None:
    return value if isinstance(value, str) and value else None


def _bool(value) -> bool | None:
    return value if isinstance(value, bool) else None


def _display_path(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(PROJECT_ROOT))
    except ValueError:
        return str(path)


def build_ficha(payload: dict) -> dict:
    """The Participação view model from a FICHA_PAYLOAD dict."""
    meta = _dict(payload.get("meta"))
    aluno = _dict(payload.get("aluno"))
    turma = _dict(payload.get("turma"))
    participacao = _dict(aluno.get("participacao"))
    oficial = _dict(aluno.get("faixa_participacao"))

    distribuicao = []
    for row in turma.get("participacao_distribuicao") or []:
        row = _dict(row)
        faixa = _faixa(row.get("faixa"))
        if not faixa:
            continue
        distribuicao.append({
            "faixa": faixa,
            "alunosTurma": _number(row.get("alunos_turma")),
            "pctTurma": _number(row.get("pct_turma")),
            "pctCota": _number(row.get("pct_norma")),
            "origem": _text(row.get("origem")),
        })
    distribuicao.sort(key=lambda r: FAIXAS.index(r["faixa"]))

    return {
        "status": "ok",
        # historico_origem.data is the date the Ficha read the student record;
        # taken as the snapshot date (docs/ficha.md, [SUPOSIÇÃO]).
        "snapshotDate": _text(_dict(aluno.get("historico_origem")).get("data")),
        "turma": _text(meta.get("turma")),
        "totalAlunos": _number(meta.get("total_alunos")),
        "participacao": {
            "cicloFechado": _bool(participacao.get("ciclo_fechado")),
            "fechamentoPrevisto": _text(participacao.get("fechamento_previsto")),
            "faixaProvavel": _faixa(participacao.get("faixa_provavel")),
            "faixaMelhor": _faixa(participacao.get("faixa_provavel_melhor")),
            "faixaPior": _faixa(participacao.get("faixa_provavel_pior")),
            "faixaOficial": _faixa(oficial.get("faixa")),
            "fatorOficial": _number(oficial.get("fator")),
        },
        "distribuicao": distribuicao,
    }


def load_ficha(path: Path | None = None) -> dict:
    """Read the snapshot for the dashboard. Never raises: a missing or
    unreadable file becomes a status the tab explains ("missing" /
    "invalid"), so the rest of the dashboard is never blocked by it."""
    path = path or FICHA_PAYLOAD_PATH
    source = _display_path(path)
    if not path.is_file():
        return {"status": "missing", "source": source}
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as e:
        return {"status": "invalid", "source": source, "error": str(e)}
    if not isinstance(payload, dict):
        return {"status": "invalid", "source": source, "error": "o JSON não é um objeto"}
    return {**build_ficha(payload), "source": source}
