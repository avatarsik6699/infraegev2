"""Unit tests for scripts/indexnow_submit.py (Change 254)."""

from __future__ import annotations

import io
import json
import unittest
from contextlib import redirect_stdout
from pathlib import Path

from scripts import indexnow_submit

ROOT = Path(__file__).resolve().parents[2]


class IndexNowSubmitTest(unittest.TestCase):
    def test_key_file_exists_and_matches_filename(self) -> None:
        key = indexnow_submit.load_key()
        self.assertEqual(key, "kodumka-indexnow-2026")
        self.assertTrue((ROOT / "apps/web/public" / f"{key}.txt").is_file())

    def test_parse_sitemap_urls_and_deduplicate(self) -> None:
        xml = b"""<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url><loc>https://kodumka.ru/</loc></url>
          <url><loc>https://kodumka.ru/ege</loc></url>
          <url><loc>https://kodumka.ru/ege</loc></url>
        </urlset>"""
        parsed = indexnow_submit.parse_sitemap_urls(xml)
        self.assertEqual(
            indexnow_submit.normalize_urls(parsed),
            ["https://kodumka.ru/", "https://kodumka.ru/ege"],
        )

    def test_rejects_foreign_hosts(self) -> None:
        with self.assertRaises(ValueError):
            indexnow_submit.normalize_urls(["https://example.com/ege"])

    def test_build_payload_and_dry_run_cli(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            code = indexnow_submit.main(
                [
                    "--dry-run",
                    "--endpoint",
                    "https://yandex.com/indexnow",
                    "--urls",
                    "https://kodumka.ru/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski",
                    "https://kodumka.ru/practice/ege-10",
                ]
            )
        self.assertEqual(code, 0)
        summary = json.loads(buf.getvalue().strip())
        self.assertTrue(summary["dry_run"])
        self.assertEqual(summary["count"], 2)
        self.assertEqual(
            summary["keyLocation"],
            "https://kodumka.ru/kodumka-indexnow-2026.txt",
        )


if __name__ == "__main__":
    unittest.main()
