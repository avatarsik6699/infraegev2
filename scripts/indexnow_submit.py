#!/usr/bin/env python3
"""IndexNow CLI submission helper for kodumka.ru (Change 254).

Reads the public verification key from ``apps/web/public/kodumka-indexnow-2026.txt``,
validates that every URL belongs to ``https://kodumka.ru/``, batches up to 10,000 URLs
per POST, and submits them to Yandex and/or Bing IndexNow endpoints.

Usage:
    python3 scripts/indexnow_submit.py --dry-run --urls https://kodumka.ru/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski
    python3 scripts/indexnow_submit.py --from-sitemap https://kodumka.ru/sitemap-static.xml --dry-run
    python3 scripts/indexnow_submit.py --from-sitemap https://kodumka.ru/sitemap-static.xml
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEY_FILE = ROOT / "apps/web/public/kodumka-indexnow-2026.txt"
HOST = "kodumka.ru"
ORIGIN = f"https://{HOST}"
DEFAULT_ENDPOINTS = (
    "https://yandex.com/indexnow",
    "https://api.indexnow.org/indexnow",
)
MAX_BATCH = 10_000


def load_key(path: Path = KEY_FILE) -> str:
    key = path.read_text(encoding="utf-8").strip()
    if not (8 <= len(key) <= 128) or any(not (ch.isalnum() or ch == "-") for ch in key):
        raise ValueError(f"Invalid IndexNow key in {path}")
    return key


def parse_sitemap_urls(xml_bytes: bytes) -> list[str]:
    root = ET.fromstring(xml_bytes)
    urls: list[str] = []
    for elem in root.iter():
        if elem.tag.endswith("}loc") or elem.tag == "loc":
            text = (elem.text or "").strip()
            if text:
                urls.append(text)
    return urls


def normalize_urls(urls: list[str]) -> list[str]:
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in urls:
        url = raw.strip()
        if not url:
            continue
        if not (url == ORIGIN or url.startswith(f"{ORIGIN}/")):
            raise ValueError(f"URL outside allowed host {HOST}: {url}")
        if url not in seen:
            seen.add(url)
            cleaned.append(url)
    return cleaned


def build_payload(urls: list[str], key: str, host: str = HOST) -> dict[str, object]:
    return {
        "host": host,
        "key": key,
        "keyLocation": f"https://{host}/{key}.txt",
        "urlList": urls,
    }


def chunked(items: list[str], size: int = MAX_BATCH) -> list[list[str]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def fetch_sitemap(url: str, timeout: int = 15) -> list[str]:
    req = urllib.request.Request(url, headers={"User-Agent": "kodumka-indexnow-cli/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310
        return parse_sitemap_urls(resp.read())


def post_batch(endpoint: str, payload: dict[str, object], timeout: int = 20) -> int:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        endpoint,
        data=data,
        method="POST",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "kodumka-indexnow-cli/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310
        return int(resp.status)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Submit kodumka.ru URLs to IndexNow.")
    parser.add_argument("--urls", nargs="*", default=[], help="Explicit URLs to submit.")
    parser.add_argument("--from-sitemap", help="Fetch URLs from a sitemap XML URL or local file.")
    parser.add_argument(
        "--endpoint",
        action="append",
        dest="endpoints",
        help="IndexNow endpoint URL (repeatable; defaults to Yandex + api.indexnow.org).",
    )
    parser.add_argument("--dry-run", action="store_true", help="Print payload without sending.")
    args = parser.parse_args(argv)

    raw_urls = list(args.urls)
    if args.from_sitemap:
        sitemap_path = Path(args.from_sitemap)
        if sitemap_path.is_file():
            raw_urls.extend(parse_sitemap_urls(sitemap_path.read_bytes()))
        else:
            raw_urls.extend(fetch_sitemap(args.from_sitemap))

    urls = normalize_urls(raw_urls)
    if not urls:
        print("No URLs provided (pass --urls or --from-sitemap).", file=sys.stderr)
        return 2

    key = load_key()
    endpoints = tuple(args.endpoints) if args.endpoints else DEFAULT_ENDPOINTS
    batches = chunked(urls, MAX_BATCH)

    for endpoint in endpoints:
        for index, batch in enumerate(batches, start=1):
            payload = build_payload(batch, key)
            if args.dry_run:
                print(
                    json.dumps(
                        {
                            "dry_run": True,
                            "endpoint": endpoint,
                            "batch": index,
                            "count": len(batch),
                            "keyLocation": payload["keyLocation"],
                            "sample": batch[:5],
                        },
                        ensure_ascii=False,
                    )
                )
                continue
            try:
                status = post_batch(endpoint, payload)
                print(f"{endpoint} batch {index} ({len(batch)} URLs): HTTP {status}")
            except urllib.error.HTTPError as err:
                print(f"{endpoint} batch {index} failed: HTTP {err.code}", file=sys.stderr)
                return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
