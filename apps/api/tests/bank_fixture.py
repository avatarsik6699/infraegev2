"""Process-wide cached canonical practice bank for fast pytest execution (Change 246)."""

from __future__ import annotations

from functools import cache
from pathlib import Path

from app.modules.practice.schemas import Bank

ROOT = Path(__file__).resolve().parents[3]
BANK_DIR = ROOT / "content/practice-bank"
BANK_PATH = BANK_DIR / "bank.json"


@cache
def canonical_bank() -> Bank:
    """Parse and Pydantic-validate the canonical bank once per pytest process."""
    return Bank.model_validate_json(BANK_PATH.read_bytes())


def canonical_bank_copy() -> Bank:
    """Return an isolated deep copy for tests that mutate bank entries in place."""
    return canonical_bank().model_copy(deep=True)
