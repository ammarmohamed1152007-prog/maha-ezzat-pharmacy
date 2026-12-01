#!/usr/bin/env python3
"""PharmaFly CSV folder bridge. Reads exported CSVs only; never opens PharmaFly's database."""
import csv
import json
import os
import time
import urllib.request
import urllib.error
from pathlib import Path

ENDPOINT = os.environ.get("PHARMAFLY_SYNC_ENDPOINT", "").strip()
TOKEN = os.environ.get("PHARMAFLY_SYNC_TOKEN", "").strip()
CSV_DIR = Path(os.environ.get("PHARMAFLY_CSV_DIR", "./incoming")).resolve()
POLL_SECONDS = max(15, int(os.environ.get("PHARMAFLY_POLL_SECONDS", "60")))
# Expected CSV headers: external_id, barcode, name_ar, name_en, price, stock, active (optional)
REQUIRED = {"external_id", "name_ar", "price", "stock"}


def parse_bool(value):
    if value is None or value.strip() == "":
        return True
    return value.strip().lower() not in {"0", "false", "no", "off", "inactive", "غير فعال", "غير نشط"}


def load_rows(path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        headers = set(reader.fieldnames or [])
        missing = REQUIRED - headers
        if missing:
            raise ValueError("CSV is missing required columns: " + ", ".join(sorted(missing)))
        products = []
        for line, row in enumerate(reader, start=2):
            if not row.get("external_id", "").strip() or not row.get("name_ar", "").strip():
                continue
            try:
                price = float(row["price"].strip().replace(",", ""))
                stock = int(float(row["stock"].strip().replace(",", "")))
            except (ValueError, TypeError):
                raise ValueError(f"Invalid price/stock at CSV line {line}")
            if price < 0 or stock < 0:
                raise ValueError(f"Negative price/stock at CSV line {line}")
            products.append({
                "external_id": row["external_id"].strip(),
                "barcode": row.get("barcode", "").strip() or None,
                "name_ar": row["name_ar"].strip(),
                "name_en": row.get("name_en", "").strip() or None,
                "price": price,
                "stock": stock,
                "active": parse_bool(row.get("active")),
            })
        return products


def post_batch(items):
    data = json.dumps({"source": "pharmafly_desktop_csv_bridge", "products": items}).encode("utf-8")
    req = urllib.request.Request(
        ENDPOINT,
        data=data,
        headers={"Content-Type": "application/json", "X-PharmaFly-Sync-Token": TOKEN},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as response:
        result = json.loads(response.read().decode("utf-8"))
        if response.status >= 300:
            raise RuntimeError(f"Sync endpoint returned HTTP {response.status}: {result}")
        return result


def sync_file(path):
    products = load_rows(path)
    if not products:
        print(f"No product rows to sync in {path.name}")
        return
    totals = {"received": 0, "created": 0, "updated": 0, "errors": 0}
    for i in range(0, len(products), 500):
        result = post_batch(products[i:i + 500])
        for k in totals:
            totals[k] += int(result.get(k, 0))
    print(f"Sync finished: received={totals['received']} created={totals['created']} updated={totals['updated']} errors={totals['errors']}")


def main():
    if not ENDPOINT or not TOKEN:
        raise SystemExit("Set PHARMAFLY_SYNC_ENDPOINT and PHARMAFLY_SYNC_TOKEN before running.")
    CSV_DIR.mkdir(parents=True, exist_ok=True)
    seen = None
    print(f"Watching export folder: {CSV_DIR} (poll {POLL_SECONDS}s)")
    while True:
        files = sorted(CSV_DIR.glob("*.csv"), key=lambda p: p.stat().st_mtime, reverse=True)
        if files:
            newest = files[0]
            signature = (str(newest), newest.stat().st_size, newest.stat().st_mtime_ns)
            if signature != seen:
                try:
                    sync_file(newest)
                    seen = signature
                except (OSError, ValueError, urllib.error.URLError, RuntimeError, json.JSONDecodeError) as e:
                    print(f"Sync error: {type(e).__name__}: {e}")
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
