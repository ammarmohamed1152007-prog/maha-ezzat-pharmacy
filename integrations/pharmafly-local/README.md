# PharmaFly Local CSV Sync Bridge (experimental setup)

This bridge is a **prepared connector**, not a confirmed PharmaFly integration. It reads CSV files that PharmaFly (or a supported export utility) writes into a local folder and sends inventory records to the pharmacy site's authenticated sync endpoint. It never reads PharmaFly's database, process memory, or undocumented interfaces.

## Required CSV columns
- `external_id`: stable item ID from the pharmacy program (mandatory; barcode alone is not used as identity)
- `name_ar`
- `price`
- `stock`

Optional: `barcode`, `name_en`, `active` (false/0/no/inactive marks the item hidden and unavailable).

## Install (Windows)
1. Install Python 3.10+ from python.org if not already available.
2. Copy this folder to a permanent location on the pharmacy PC.
3. Create an environment file outside Git with:
   - `PHARMAFLY_SYNC_ENDPOINT=https://maha-ezzat-pharmacy-gamma.vercel.app/api/integrations/pharmafly/sync`
   - `PHARMAFLY_SYNC_TOKEN=<a long random secret>`
   - `PHARMAFLY_CSV_DIR=C:\\PharmaFlyExports`
   - `PHARMAFLY_POLL_SECONDS=60`
4. Until PharmaFly confirms an automatic export format/path, do **not** start this bridge. Test with a sanitized sample CSV first.
5. When automatic CSV export is configured, run: `python pharmafly_csv_bridge.py`.

The current bridge expects UTF-8/UTF-8-BOM CSV headers exactly as listed above. If PharmaFly's export headers differ, map them after receiving a sample file.

## Safety
- The website endpoint is disabled (503) until the server secret and Supabase service-role key are configured.
- Use a dedicated sync token, not the pharmacy admin password.
- Keep the service-role key server-side only and never place it on the pharmacy PC.
- Product records are matched by PharmaFly's stable external ID. New rows are added; existing linked rows have name, price, barcode, quantity and availability refreshed. Products with zero stock stay visible but cannot be ordered. Inactive records are hidden.
- It is read-only toward PharmaFly. No sales or stock deductions are written back.
- Do not use database scraping, reverse engineering, or unofficial database access.

## CSV example
```csv
external_id,barcode,name_ar,name_en,price,stock,active
P-0001,6221234567890,مثال دواء,Sample medicine,25.00,12,true
```
