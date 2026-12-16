import pytest


@pytest.fixture(autouse=True)
def no_local_ficha(tmp_path, monkeypatch):
    """The real ficha/payload.local.json holds personal data: no test may
    read it. Callers of load_ficha() without a path (cli/server.py, the
    Abrir Dashboard command) get a missing file instead; tests that need a
    snapshot pass tests/fixtures/ficha_payload.json explicitly."""
    monkeypatch.setattr("adalove.report.ficha.FICHA_PAYLOAD_PATH", tmp_path / "sem-ficha" / "payload.local.json")
