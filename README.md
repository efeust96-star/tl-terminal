# Ağababa Terminal · TCMB

A single self-contained page about the Central Bank of the Republic of Türkiye:

- **CBLQ** – where banks' TRY liquidity surplus/deficit comes from, item by item from the analytical balance sheet
- **CBBS** – analytical balance sheet: reserve money, NFA vs NDA, FX liabilities, Treasury deposits
- **CBRS** – reserves: gross (gold/FX), net, net excluding CBRT swaps, swap stocks, IRFCL composition

Live: https://efeust96-star.github.io/tl-terminal/

## How it is updated

`data/` holds raw EVDS answers. A scheduled task runs every weekday:

1. `python3 scripts/update.py plan` prints four small EVDS calls (only the last few weeks of each series).
2. Each answer is saved verbatim to `data/delta/<id>.txt`.
3. `python3 scripts/update.py merge` merges them into `data/<id>.txt` by date.
4. `python3 build.py` rebuilds `index.html`; the result is committed and pushed.

Only the recent window passes through the model, so a refresh costs a few thousand tokens.
