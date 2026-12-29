#!/usr/bin/env python3
"""Live BIST 100 probabilistic price forecasting pipeline for Ağababa Terminal.

Runs sequentially with low peak RAM (CPU-safe on GitHub Actions, GPU-fast on Colab):
  - Google TimesFM 3.0 (google/timesfm-3.0-pytorch)
  - Amazon Chronos-2 (amazon/chronos-2)
  - Amazon Chronos-3-Base (amazon/chronos-3-base)  [clip_nonnegative=(mode=="price"), snap_integers=False]
  - LightGBM Quantile v2 (1H and 1D ONLY; excluded from 1M where it overfits)

Outputs:
  - data/ai_fcst.json       (consumed lazily by src/aifcst.js)
  - data/ai_fcst_hist.json  (bounded rolling forecast log for live OOS scoring & Damped ACI)

Verified v2 walk-forward design reused verbatim from ml_benchmark_v2/bist_v2_pipeline.py:
  - Strict timezone causality: US-close tickers shifted +1 BIST trading day
  - Strict publication lags: eq_flow/cr_loans +7d, drv_card +14d, EVDS monthly +35d
  - fa_bist.txt used ONLY for universe selection (in100, name, sector, mcap)
  - Sequential model loading/unloading with explicit gc.collect() / torch.cuda.empty_cache()
"""
from __future__ import annotations

import argparse
import gc
import json
import math
import os
import re
import sys
import time
import warnings
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

warnings.filterwarnings("ignore")

ROOT = Path(__file__).resolve().parent.parent
REPO_DATA = ROOT / "data"

FLAGSHIP_10 = ["THYAO", "ASELS", "TUPRS", "GARAN", "AKBNK", "BIMAS", "EREGL", "FROTO", "TCELL", "KCHOL"]

US_CLOSE_TICKERS = {
    "tur": "TUR", "spy": "SPY", "eem": "EEM", "vix": "^VIX",
    "tnx": "^TNX", "hyg": "HYG", "emb": "EMB",
}
CONTEMP_TICKERS = {
    "xu100": "XU100.IS", "usdtry": "TRY=X", "eurtry": "EURTRY=X",
    "gold": "GC=F", "oil": "CL=F", "brent": "BZ=F", "copper": "HG=F",
}
ALL_MARKET_TICKERS = {**CONTEMP_TICKERS, **US_CLOSE_TICKERS}
RISK_HIST_MAP = {
    "xu100": "XU100.IS", "usdtry": "USDTRY=X", "eurtry": "EURTRY=X",
    "spy": "SPY", "eem": "EEM", "vix": "^VIX", "gold": "GC=F",
    "oil": "CL=F", "tnx": "^TNX", "hyg": "HYG", "emb": "EMB",
}

# Exact verified v2 feature sets (zero static fundamentals!)
DAILY_PAST_FULL = [
    "ret_1", "ret_5", "ret_21", "range_vol", "gk_vol", "ewma_vol", "vol_z20", "rsi_14",
    "ema20_gap", "ema60_gap", "beta_20", "alpha_ret", "alpha_ret5",
    "sec_ret1", "sec_ret5", "sec_ret21", "sec_vol20", "rel_sec_ret1", "rel_sec_ret5",
    "breadth_up_pct", "breadth_a50", "breadth_ew_ret1", "breadth_ew_ret5", "breadth_disp",
    "xu100_ret1", "xu100_ret5", "usdtry_ret1", "usdtry_ret5", "eurtry_ret1",
    "gold_ret5", "oil_ret5", "brent_ret5", "copper_ret5",
    "tur_ret1", "tur_ret5", "spy_ret1", "eem_ret1", "hyg_ret1", "emb_ret1",
    "vix_lvl", "tnx_chg1", "tnx_chg5", "tur_minus_xu100_usd",
    "tlref_minus_fund", "tlref_chg5", "tlref_chg21", "real_rate", "ex_ante_real_rate",
    "policy_slope_12m", "implied_fx_depr_12m", "foreign_flow_ratio",
    "loan_growth_4w", "card_spend_4w", "reer_chg3m", "rate_diff_tr_us",
    "ip_yoy", "cap_util", "real_conf",
]
DAILY_PAST_COMPACT = [
    "xu100_ret1", "usdtry_ret1", "tur_ret1", "vix_lvl",
    "sec_ret1", "rel_sec_ret1", "breadth_up_pct",
    "tlref_chg5", "ex_ante_real_rate", "foreign_flow_ratio",
]
DAILY_PF_COLS = ["dow_sin", "dow_cos", "month_sin", "month_cos", "is_month_end", "log_gap_days"]

HOURLY_PAST_FULL = [
    "ret_1", "ret_4", "ret_8", "range_vol", "gk_vol", "ewma_vol", "vol_z20", "rsi_14",
    "ema20_gap", "beta_20", "alpha_ret",
    "xu100_ret1", "usdtry_ret1", "eurtry_ret1", "vix_lvl", "gold_ret1", "brent_ret1", "tur_ret1",
    "h_breadth_up", "h_breadth_ew_ret1", "h_sec_ret1", "h_rel_sec_ret1",
]
HOURLY_PAST_COMPACT = [
    "xu100_ret1", "usdtry_ret1", "tur_ret1", "vix_lvl",
    "h_sec_ret1", "h_rel_sec_ret1", "h_breadth_up", "ewma_vol",
]
HOURLY_PF_COLS = ["hour_sin", "hour_cos", "dow_sin", "dow_cos", "log_gap_hours", "is_open_bar", "is_close_bar"]

Z80 = 1.2815515655446004

# Verified v2 benchmark fallback weights (until live OOS scoreboard warms up)
DEFAULT_WEIGHTS = {
    "1h": {"TFM3": 0.2560, "C2": 0.2520, "C3": 0.2490, "LGBM": 0.2430},
    "1d": {"TFM3": 0.2605, "C2": 0.2545, "C3": 0.2520, "LGBM": 0.2329},
    "1m": {"TFM3": 0.3396, "C2": 0.3318, "C3": 0.3286},  # NO LGBM on 1M
}

# Exact verified v2 walk-forward scoreboard (from ml_benchmark_v2/results_v2_summary.json)
BENCHMARK_V2 = {
    "note": "4.250 OOS · BIST 100 · Sıkı nedensel walk-forward + blok bootstrap 1.000 tekrar",
    "1h": {
        "n_obs": 1250, "n_stocks": 25, "n_cutoffs": 50, "model": "Ens_3TSFM",
        "pb_skill_pct": 4.87, "pb_ci95": [3.22, 6.63], "pb_p": 0.000,
        "mae_skill_pct": 2.97, "hit_pct": 62.9, "hit_p": 0.000, "hc_hit_pct": 74.1,
        "rank_ic": 0.128, "ic_p": 0.001, "cov80_raw": 82.1, "cov80_cal": 78.3,
        "ls_net_bps": -1.8, "ls_sharpe": -0.61,
        "hybrid_4m_pb_skill_pct": 5.62, "hybrid_4m_ic": 0.131,
        "cost_note": "10 bps gidiş-dönüş işlem maliyeti dahil: 1S tek başına gün içi trade için maliyet üstü değil",
    },
    "1d": {
        "n_obs": 2000, "n_stocks": 50, "n_cutoffs": 40, "model": "Ens_3TSFM",
        "pb_skill_pct": 1.59, "pb_ci95": [0.31, 3.11], "pb_p": 0.007,
        "mae_skill_pct": 0.34, "hit_pct": 54.3, "hit_p": 0.042, "hc_hit_pct": 56.5,
        "rank_ic": 0.029, "ic_p": 0.121, "cov80_raw": 77.7, "cov80_cal": 79.9,
        "ls_net_bps": -8.2, "ls_sharpe": -0.58,
        "ens_2tsfm_pb_skill_pct": 1.76, "hybrid_4m_pb_skill_pct": 1.43, "hybrid_4m_ls_bps": 5.7,
    },
    "1m": {
        "n_obs": 1000, "n_stocks": 50, "n_cutoffs": 20, "model": "Ens_3TSFM",
        "pb_skill_pct": 1.87, "pb_ci95": [-1.23, 5.07], "pb_p": 0.118,
        "mae_skill_pct": -0.76, "hit_pct": 51.1, "hit_p": 0.351, "hc_hit_pct": 53.5,
        "rank_ic": 0.048, "ic_p": 0.120, "cov80_raw": 81.2, "cov80_cal": 78.6,
        "ls_net_bps": 178.8, "ls_sharpe": 1.23,
        "non_overlap_500": {
            "n_obs": 500, "pb_skill_pct": 5.96, "mae_skill_pct": 1.54,
            "rmse_skill_pct": 2.01, "hit_pct": 55.0, "hc_hit_pct": 60.0,
            "rank_ic": 0.158, "cov80_cal": 78.4, "ls_net_bps": 612.2, "ls_sharpe": 2.96,
        },
        "lgbm_note": "LightGBM 1A ufkunda aşırı öğrenme nedeniyle (-13% ila -22% PB) ensemble dışıdır.",
    },
    "lora_note": "TimesFM 3.0 LoRA: Hisse başı sıfırdan eğitim çalışmıyor (val Δ=0). 1S Global BIST LoRA +0.06 pp iyileşme verdi; kovaryatlı Zero-Shot (+4.33%) tek değişkenli LoRA'nın (+1.86%) 2,3 katı.",
}

# Verified v2 1M sector reliability priors (blended daily with live OOS scores via Empirical Bayes)
SECTOR_RELIABILITY_PRIOR = {
    "Finans": {"tier": "high", "pb_skill_1m": 8.24, "hit_1m": 57.5, "n_stocks": 13},
    "Ulaştırma": {"tier": "high", "pb_skill_1m": 3.89, "hit_1m": 68.8, "n_stocks": 4},
    "Endüstriyel hizmetler": {"tier": "med", "pb_skill_1m": 1.31, "hit_1m": 55.0, "n_stocks": 3},
    "Metal ve madencilik": {"tier": "med", "pb_skill_1m": 0.36, "hit_1m": 47.5, "n_stocks": 6},
    "Dayanıksız tüketim": {"tier": "med", "pb_skill_1m": -0.54, "hit_1m": 51.7, "n_stocks": 3},
    "Diğer": {"tier": "med", "pb_skill_1m": -1.02, "hit_1m": 45.7, "n_stocks": 10},
    "Kamu hizmetleri (enerji)": {"tier": "med", "pb_skill_1m": -1.10, "hit_1m": 40.4, "n_stocks": 5},
    "Perakende": {"tier": "low", "pb_skill_1m": -5.83, "hit_1m": 50.0, "n_stocks": 3},
    "Dayanıklı tüketim": {"tier": "low", "pb_skill_1m": -7.66, "hit_1m": 38.3, "n_stocks": 3},
}
SECTOR_RELIABILITY = SECTOR_RELIABILITY_PRIOR


# ----------------------------------------------------------------------
# Utility helpers
# ----------------------------------------------------------------------
def log(msg: str) -> None:
    ts = datetime.now(timezone.utc).strftime("%H:%M:%S")
    print(f"[{ts}] {msg}", flush=True)


def peak_rss_mb() -> Optional[float]:
    try:
        import resource
        ru = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        # Linux returns KiB, macOS returns bytes
        if sys.platform == "darwin":
            return round(ru / (1024 ** 2), 1)
        return round(ru / 1024.0, 1)
    except Exception:
        return None


def _sf(v, nd: int = 4) -> Optional[float]:
    try:
        fv = float(v)
        return round(fv, nd) if math.isfinite(fv) else None
    except Exception:
        return None


def _clean(arr, fill: float = 0.0) -> np.ndarray:
    a = np.asarray(arr, dtype=np.float32)
    return np.where(np.isfinite(a), a, fill)


def pinball_loss(y_true: np.ndarray, y_pred: np.ndarray, q: float) -> np.ndarray:
    d = y_true - y_pred
    return np.maximum(q * d, (q - 1.0) * d)


def resolve_device(req: str) -> str:
    if req in ("cpu", "cuda"):
        return req
    try:
        import torch
        return "cuda" if torch.cuda.is_available() else "cpu"
    except Exception:
        return "cpu"


def free_memory() -> None:
    gc.collect()
    try:
        import torch
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
    except Exception:
        pass


# ----------------------------------------------------------------------
# Data loading (strictly causal v2 pipeline)
# ----------------------------------------------------------------------
def parse_md_table(path: Path, date_fmt: str = "%d-%m-%Y") -> pd.DataFrame:
    if not path.exists():
        return pd.DataFrame()
    lines = path.read_text(encoding="utf-8").splitlines()
    header, rows = None, []
    for line in lines:
        s = line.strip()
        if not s.startswith("|"):
            continue
        parts = [c.strip() for c in s.strip("|").split("|")]
        if header is None:
            header = parts
            continue
        if all(re.fullmatch(r"-+", c.replace(":", "").strip()) for c in parts if c):
            continue
        if len(parts) != len(header):
            continue
        rows.append(parts)
    if not header or not rows:
        return pd.DataFrame()
    df = pd.DataFrame(rows, columns=header)
    if date_fmt == "YYYY-M":
        def _parse_ym(x):
            m = re.match(r"(\d{4})-(\d{1,2})", str(x).strip())
            if not m:
                return pd.NaT
            return pd.Timestamp(year=int(m.group(1)), month=int(m.group(2)), day=1) + pd.offsets.MonthEnd(0)
        df["date"] = df["Tarih"].map(_parse_ym)
    else:
        df["date"] = pd.to_datetime(df["Tarih"], format=date_fmt, errors="coerce")
    df = df.dropna(subset=["date"]).drop(columns=["Tarih", "YEARWEEK"], errors="ignore")
    for c in df.columns:
        if c != "date":
            df[c] = pd.to_numeric(df[c].replace("", np.nan), errors="coerce")
    return df.sort_values("date").drop_duplicates("date", keep="last").set_index("date")


def parse_fa_bist_universe() -> pd.DataFrame:
    """Parse ONLY symbol, name, sector, mcap, in100 from fa_bist.txt (NO static ratios as features!)."""
    lines = (REPO_DATA / "fa_bist.txt").read_text(encoding="utf-8").splitlines()
    i = lines.index("```tsv")
    cols = lines[i + 1].split("\t")
    rows = [l.split("\t") for l in lines[i + 2:] if l and not l.startswith("```")]
    df = pd.DataFrame([r + [""] * (len(cols) - len(r)) for r in rows], columns=cols)
    df["mcap"] = pd.to_numeric(df["mcap"], errors="coerce").fillna(0.0)
    df["in100"] = pd.to_numeric(df["in100"], errors="coerce").fillna(0).astype(int)
    if "name" not in df.columns:
        df["name"] = df["symbol"]
    return df[["symbol", "name", "sector", "mcap", "in100"]].copy()


def select_universes(n_daily: int = 50, n_hourly: int = 25):
    meta = parse_fa_bist_universe()
    b100 = meta[meta["in100"] == 1].sort_values("mcap", ascending=False).copy()
    valid_b100: List[str] = []
    stock_sector: Dict[str, str] = {}
    stock_name: Dict[str, str] = {}
    stock_mcap: Dict[str, float] = {}
    px_raw: Dict[str, pd.DataFrame] = {}

    for _, row in b100.iterrows():
        s = row["symbol"].strip()
        p = REPO_DATA / "px" / f"{s}.tsv"
        if not p.exists():
            continue
        df = pd.read_csv(p, sep="\t")
        if len(df) < 420:
            continue
        df["date"] = pd.to_datetime(df["date"]).dt.normalize()
        df = df.sort_values("date").drop_duplicates("date", keep="last").set_index("date")
        if df["close"].isna().mean() > 0.02:
            continue
        valid_b100.append(s)
        stock_sector[s] = str(row["sector"]).strip() if str(row["sector"]).strip() else "Diğer"
        stock_name[s] = str(row["name"]).strip() if str(row["name"]).strip() else s
        stock_mcap[s] = float(row["mcap"])
        px_raw[s] = df

    cnt = Counter()
    for df in px_raw.values():
        cnt.update(df.index)
    thr = max(1, int(0.90 * len(valid_b100)))
    common_dates = pd.DatetimeIndex(sorted([d for d, c in cnt.items() if c >= thr]))

    b100_aligned: Dict[str, pd.DataFrame] = {}
    for s in valid_b100:
        d = px_raw[s].reindex(common_dates).copy()
        d["close"] = d["close"].ffill().bfill()
        for col in ["open", "high", "low"]:
            d[col] = d[col].fillna(d["close"])
        d["volume"] = d["volume"].fillna(0.0)
        b100_aligned[s] = d

    picked = [s for s in FLAGSHIP_10 if s in valid_b100]
    for s in valid_b100:
        if s not in picked and len(picked) < n_daily:
            picked.append(s)
    picked = picked[:n_daily]
    picked_h = picked[:min(n_hourly, len(picked))]
    return b100_aligned, common_dates, valid_b100, picked, picked_h, stock_name, stock_sector, stock_mcap


def load_risk_hist() -> pd.DataFrame:
    path = REPO_DATA / "risk_hist.txt"
    if not path.exists():
        return pd.DataFrame()
    raw = json.loads(path.read_text(encoding="utf-8"))
    series_dict = raw.get("series", {})
    frames = {}
    for col, repo_key in RISK_HIST_MAP.items():
        items = series_dict.get(repo_key, [])
        if items and isinstance(items[0], list):
            frames[col] = pd.Series({pd.to_datetime(x[0]): float(x[1]) for x in items if x[1] is not None})
        elif items and isinstance(items[0], dict):
            frames[col] = pd.Series({pd.to_datetime(x["date"]): float(x["close"]) for x in items if x.get("close") is not None})
    if not frames:
        return pd.DataFrame()
    df = pd.DataFrame(frames).sort_index()
    df.index = pd.to_datetime(df.index).tz_localize(None).normalize()
    return df[~df.index.duplicated(keep="last")]


def fetch_yf_daily_market(start_dt: pd.Timestamp) -> pd.DataFrame:
    import yfinance as yf
    start_str = (start_dt - pd.Timedelta(days=45)).strftime("%Y-%m-%d")
    raw = yf.download(
        list(ALL_MARKET_TICKERS.values()),
        start=start_str, interval="1d", auto_adjust=True, progress=False, threads=True,
    )
    if raw is None or len(raw) == 0:
        return pd.DataFrame()
    close = raw["Close"] if isinstance(raw.columns, pd.MultiIndex) else raw[["Close"]]
    out = pd.DataFrame(index=pd.to_datetime(close.index).tz_localize(None).normalize())
    for col, tk in ALL_MARKET_TICKERS.items():
        if tk in close.columns:
            out[col] = pd.to_numeric(close[tk], errors="coerce").values
    return out[~out.index.duplicated(keep="last")].sort_index()


def compute_rsi(close: pd.Series, period: int = 14) -> pd.Series:
    delta = close.diff()
    gain = delta.clip(lower=0.0).ewm(alpha=1.0 / period, adjust=False, min_periods=period).mean()
    loss = (-delta.clip(upper=0.0)).ewm(alpha=1.0 / period, adjust=False, min_periods=period).mean()
    return 100.0 - (100.0 / (1.0 + gain / loss.replace(0, np.nan)))


def add_calendar_cols(df: pd.DataFrame) -> pd.DataFrame:
    idx = pd.to_datetime(df.index)
    df["dow_sin"] = np.sin(2 * np.pi * idx.dayofweek.values / 5.0)
    df["dow_cos"] = np.cos(2 * np.pi * idx.dayofweek.values / 5.0)
    df["month_sin"] = np.sin(2 * np.pi * idx.month.values / 12.0)
    df["month_cos"] = np.cos(2 * np.pi * idx.month.values / 12.0)
    df["is_month_end"] = (idx.is_month_end | (idx + pd.offsets.BDay(2)).is_month_end).astype(float)
    df["log_gap_days"] = np.log1p(np.clip(idx.to_series().diff().dt.days.fillna(1.0).values - 1.0, 0.0, 15.0))
    return df


def build_macro_daily_v2(trading_dates: pd.DatetimeIndex, warn_list: List[str]) -> Tuple[pd.DataFrame, dict]:
    try:
        yf_mkt = fetch_yf_daily_market(trading_dates.min())
    except Exception as e:
        warn_list.append(f"yfinance daily fallback: {e}")
        yf_mkt = pd.DataFrame()
    repo_mkt = load_risk_hist()
    all_idx = yf_mkt.index.union(repo_mkt.index).sort_values() if (len(yf_mkt) or len(repo_mkt)) else trading_dates
    mkt = pd.DataFrame(index=all_idx)
    for col in ALL_MARKET_TICKERS.keys():
        s_yf = yf_mkt[col] if col in yf_mkt.columns else pd.Series(index=all_idx, dtype=float)
        s_rp = repo_mkt[col] if col in repo_mkt.columns else pd.Series(index=all_idx, dtype=float)
        mkt[col] = s_rp.combine_first(s_yf)
    mkt = mkt.sort_index().ffill()
    full_idx = mkt.index.union(trading_dates).sort_values()
    mkt = mkt.reindex(full_idx).ffill()

    p = mkt.reindex(trading_dates).copy()
    # STRICT TIMEZONE CAUSALITY: US-close series shifted +1 BIST trading day
    for col in US_CLOSE_TICKERS.keys():
        p[f"{col}_lag1"] = p[col].shift(1).bfill()

    rates = pd.concat([
        parse_md_table(REPO_DATA / "rates_hist.txt", "%d-%m-%Y"),
        parse_md_table(REPO_DATA / "rates.txt", "%d-%m-%Y"),
    ], axis=0)
    if not rates.empty:
        rates = rates[~rates.index.duplicated(keep="last")].sort_index()

    fx_long = parse_md_table(REPO_DATA / "fx_long.txt", "YYYY-M")
    mm_long = parse_md_table(REPO_DATA / "mm_long.txt", "YYYY-M")
    eco_long = parse_md_table(REPO_DATA / "eco_long.txt", "YYYY-M")
    mm_sv = parse_md_table(REPO_DATA / "mm_sv.txt", "YYYY-M")

    # Graceful fallbacks for tl-terminal / compact EVDS layouts
    if mm_long.empty:
        mm_long = parse_md_table(REPO_DATA / "eco_cpi.txt", "YYYY-M")
    if eco_long.empty:
        eco_long = parse_md_table(REPO_DATA / "eco_act.txt", "YYYY-M")
    if mm_sv.empty:
        mm_sv = parse_md_table(REPO_DATA / "pka.txt", "YYYY-M")
    if fx_long.empty:
        _reer = parse_md_table(REPO_DATA / "reer.txt", "YYYY-M")
        _pka = parse_md_table(REPO_DATA / "pka.txt", "YYYY-M")
        _pol = parse_md_table(REPO_DATA / "polrates1.txt", "YYYY-M")
        _parts = [d for d in (_reer, _pka, _pol) if not d.empty]
        if _parts:
            fx_long = pd.concat(_parts, axis=1)
            fx_long = fx_long.loc[:, ~fx_long.columns.duplicated()].sort_index()

    if "TP_TUKFIY2025_GENEL" in mm_long.columns:
        mm_long["cpi_yoy"] = mm_long["TP_TUKFIY2025_GENEL"].pct_change(12) * 100.0
    if "TP_TSANAYMT2021_BCD" in eco_long.columns:
        eco_long["ip_yoy"] = eco_long["TP_TSANAYMT2021_BCD"].pct_change(12) * 100.0
    for dfm in [fx_long, mm_long, eco_long, mm_sv]:
        if not dfm.empty:
            dfm.index = dfm.index + pd.Timedelta(days=35)

    eq_flow = parse_md_table(REPO_DATA / "eq_flow.txt", "%d-%m-%Y")
    if eq_flow.empty:
        eq_flow = parse_md_table(REPO_DATA / "nonres.txt", "%d-%m-%Y")
        if not eq_flow.empty and "TP_MKNETHAR_M7" not in eq_flow.columns and "TP_MKNETHAR_M1" in eq_flow.columns:
            eq_flow["TP_MKNETHAR_M7"] = eq_flow["TP_MKNETHAR_M1"].diff(1)
    if not eq_flow.empty and "TP_MKNETHAR_M7" in eq_flow.columns:
        eq_flow["foreign_flow_4w"] = eq_flow["TP_MKNETHAR_M7"].rolling(4, min_periods=1).sum()
        eq_flow.index = eq_flow.index + pd.Timedelta(days=7)

    cr_loans = parse_md_table(REPO_DATA / "cr_loans.txt", "%d-%m-%Y")
    if not cr_loans.empty and "TP_HPBITABLO6_1" in cr_loans.columns:
        cr_loans["loan_growth_4w"] = cr_loans["TP_HPBITABLO6_1"].pct_change(4) * 100.0
        cr_loans.index = cr_loans.index + pd.Timedelta(days=7)

    drv_card = parse_md_table(REPO_DATA / "drv_card.txt", "%d-%m-%Y")
    if not drv_card.empty:
        tot_col = next((c for c in drv_card.columns if "TOPLAM" in c.upper() or c.endswith("_1")), drv_card.columns[0])
        drv_card["card_spend_4w"] = drv_card[tot_col].rolling(4, min_periods=1).sum().pct_change(4) * 100.0
        drv_card["card_spend_4w"] = drv_card["card_spend_4w"].clip(-50, 50)
        drv_card.index = drv_card.index + pd.Timedelta(days=14)

    def _align_ffill(src_df, col_map):
        if src_df.empty:
            return
        al = src_df.reindex(full_idx.union(src_df.index).sort_values()).ffill().reindex(trading_dates)
        for out_c, in_c in col_map.items():
            if in_c in al.columns:
                p[out_c] = al[in_c].values

    _align_ffill(rates, {"tlref_raw": "TP_BISTTLREF_ORAN", "cbrt_fund_daily": "TP_APIFON4"})
    _align_ffill(mm_long, {"cbrt_fund_m": "TP_APIFON4", "cpi_yoy": "cpi_yoy"})
    _align_ffill(fx_long, {"reer": "TP_RK_T1_Y", "fx_survey_12m": "TP_PKAUO_S05_C_U", "us_policy": "TP_BISPOLFAIZ_USA"})
    _align_ffill(eco_long, {"ip_yoy": "ip_yoy", "cap_util": "TP_KKO_MA", "real_conf": "TP_GY1_N2"})
    _align_ffill(mm_sv, {"exp_next_policy": "TP_PKAUO_S04_C_U", "exp_12m_policy": "TP_PKAUO_S04_D_U", "exp_12m_cpi": "TP_PKAUO_S01_E_U"})
    _align_ffill(eq_flow, {"foreign_hold": "TP_MKNETHAR_M1", "foreign_flow_1w": "TP_MKNETHAR_M7", "foreign_flow_4w": "foreign_flow_4w"})
    _align_ffill(cr_loans, {"loan_growth_4w": "loan_growth_4w"})
    _align_ffill(drv_card, {"card_spend_4w": "card_spend_4w"})

    for c in ["tlref_raw", "cbrt_fund_daily", "cbrt_fund_m", "cpi_yoy", "reer", "fx_survey_12m", "us_policy",
              "ip_yoy", "cap_util", "real_conf", "exp_next_policy", "exp_12m_policy", "exp_12m_cpi",
              "foreign_hold", "foreign_flow_1w", "foreign_flow_4w"]:
        if c not in p.columns:
            p[c] = np.nan

    p["tlref"] = p["tlref_raw"].combine_first(p["cbrt_fund_m"])
    p["cbrt_fund"] = p["cbrt_fund_daily"].combine_first(p["cbrt_fund_m"])
    p["loan_growth_4w"] = p["loan_growth_4w"].fillna(0.0) if "loan_growth_4w" in p.columns else 0.0
    p["card_spend_4w"] = p["card_spend_4w"].fillna(0.0) if "card_spend_4w" in p.columns else 0.0

    for col in ["xu100", "usdtry", "eurtry", "gold", "oil", "brent", "copper"]:
        p[f"{col}_ret1"] = np.log(p[col] / p[col].shift(1))
        p[f"{col}_ret5"] = np.log(p[col] / p[col].shift(5))
    for col in ["tur", "spy", "eem", "hyg", "emb"]:
        lc = f"{col}_lag1"
        p[f"{col}_ret1"] = np.log(p[lc] / p[lc].shift(1))
        p[f"{col}_ret5"] = np.log(p[lc] / p[lc].shift(5))
    p["vix_lvl"] = np.log(p["vix_lag1"].clip(lower=1.0))
    p["tnx_chg1"] = p["tnx_lag1"].diff(1)
    p["tnx_chg5"] = p["tnx_lag1"].diff(5)
    p["xu100_usd_ret1"] = p["xu100_ret1"] - p["usdtry_ret1"]
    p["tur_minus_xu100_usd"] = p["tur_ret1"] - p["xu100_usd_ret1"]

    p["tlref_minus_fund"] = p["tlref"] - p["cbrt_fund"]
    p["tlref_chg5"] = p["tlref"].diff(5)
    p["tlref_chg21"] = p["tlref"].diff(21)
    p["real_rate"] = p["tlref"] - p["cpi_yoy"]
    p["ex_ante_real_rate"] = p["tlref"] - p["exp_12m_cpi"]
    p["policy_slope_12m"] = p["exp_12m_policy"] - p["tlref"]
    p["implied_fx_depr_12m"] = np.log((p["fx_survey_12m"] / p["usdtry"]).clip(lower=0.5, upper=3.0))
    p["foreign_flow_ratio"] = (p["foreign_flow_4w"] / p["foreign_hold"].replace(0, np.nan)) * 100.0
    p["reer_chg3m"] = p["reer"].pct_change(63) * 100.0
    p["rate_diff_tr_us"] = p["tlref"] - p["us_policy"]
    p = add_calendar_cols(p)

    last = p.iloc[-1]
    regime = {
        "usdtry": _sf(last.get("usdtry"), 2),
        "xu100": _sf(last.get("xu100"), 1),
        "tlref": _sf(last.get("tlref"), 2),
        "cpi_yoy": _sf(last.get("cpi_yoy"), 2),
        "real_rate": _sf(last.get("real_rate"), 2),
        "ex_ante_real_rate": _sf(last.get("ex_ante_real_rate"), 2),
        "vix": _sf(last.get("vix_lag1"), 2),
        "foreign_flow_4w": _sf(last.get("foreign_flow_4w"), 1),
        "brent": _sf(last.get("brent"), 2),
    }
    return p, regime


def compute_bist100_breadth_and_peers(b100_aligned, common_dates, stock_sector):
    closes = pd.DataFrame({s: df["close"].values for s, df in b100_aligned.items()}, index=common_dates)
    rets = np.log(closes / closes.shift(1))
    ma50 = closes.rolling(50, min_periods=10).mean()

    breadth = pd.DataFrame(index=common_dates)
    breadth["breadth_up_pct"] = (rets > 0).mean(axis=1)
    breadth["breadth_a50"] = (closes > ma50).mean(axis=1)
    breadth["breadth_ew_ret1"] = rets.mean(axis=1)
    breadth["breadth_ew_ret5"] = breadth["breadth_ew_ret1"].rolling(5, min_periods=1).sum()
    breadth["breadth_disp"] = rets.std(axis=1).fillna(0.0)

    sec_members: Dict[str, List[str]] = {}
    for s in closes.columns:
        sec_members.setdefault(stock_sector.get(s, "Diğer"), []).append(s)

    def get_loo_sector(s):
        sec = stock_sector.get(s, "Diğer")
        peers = [p for p in sec_members.get(sec, []) if p != s]
        if len(peers) >= 3:
            sr1 = rets[peers].mean(axis=1)
        else:
            sr1 = rets[[p for p in closes.columns if p != s]].mean(axis=1)
        sr5 = sr1.rolling(5, min_periods=1).sum()
        sr21 = sr1.rolling(21, min_periods=5).sum()
        sv20 = np.sqrt(sr1.pow(2).ewm(span=20, adjust=False, min_periods=5).mean().clip(lower=1e-8))
        return pd.DataFrame({"sec_ret1": sr1, "sec_ret5": sr5, "sec_ret21": sr21, "sec_vol20": sv20}, index=common_dates)

    return breadth, get_loo_sector


def add_technicals(df: pd.DataFrame, mkt_ret_col: str = "xu100_ret1", is_hourly: bool = False) -> pd.DataFrame:
    out = df.copy()
    eps = 1e-8
    c = out["close"].astype(float)
    o, h, l = out["open"].astype(float), out["high"].astype(float), out["low"].astype(float)
    v = out["volume"].astype(float).clip(lower=0.0)

    out["ret_1"] = np.log(c / c.shift(1))
    if is_hourly:
        out["ret_4"] = np.log(c / c.shift(4))
        out["ret_8"] = np.log(c / c.shift(8))
    else:
        out["ret_5"] = np.log(c / c.shift(5))
        out["ret_21"] = np.log(c / c.shift(21))

    hl = np.log(h.clip(lower=eps) / l.clip(lower=eps))
    co = np.log(c.clip(lower=eps) / o.clip(lower=eps))
    out["range_vol"] = hl / np.sqrt(4.0 * np.log(2.0))
    out["gk_vol"] = np.sqrt((0.5 * hl**2 - (2.0 * np.log(2.0) - 1.0) * co**2).clip(lower=1e-10))
    ewma_var = out["ret_1"].pow(2).ewm(span=20, adjust=False, min_periods=5).mean()
    out["ewma_vol"] = np.sqrt(ewma_var.clip(lower=1e-8))
    out["ewma_vol_lag1"] = out["ewma_vol"].shift(1)
    out["z_ret"] = (out["ret_1"] / out["ewma_vol_lag1"].replace(0, np.nan)).clip(-5.0, 5.0)
    lv = np.log1p(v)
    out["vol_z20"] = ((lv - lv.rolling(20, min_periods=5).mean()) / lv.rolling(20, min_periods=5).std().replace(0, np.nan)).clip(-4.0, 4.0)
    out["rsi_14"] = (compute_rsi(c, 14) - 50.0) / 50.0
    out["ema20_gap"] = np.log(c / c.ewm(span=20, adjust=False).mean())
    out["ema60_gap"] = np.log(c / c.ewm(span=60, adjust=False).mean())

    if mkt_ret_col in out.columns:
        mr = out[mkt_ret_col]
        cov = out["ret_1"].rolling(20, min_periods=10).cov(mr)
        var = mr.rolling(20, min_periods=10).var().replace(0, np.nan)
        out["beta_20"] = (cov / var).clip(-1.0, 3.5).fillna(1.0)
        out["alpha_ret"] = out["ret_1"] - mr
        out["alpha_ret5"] = out["alpha_ret"].rolling(5, min_periods=1).sum()
    return out


def build_daily_dataset(n_daily: int, n_hourly: int, warn_list: List[str]):
    b100, d_idx, valid_b100, s_daily, s_hourly, name_map, sec_map, mcap_map = select_universes(n_daily, n_hourly)
    log(f"Daily universe: {len(s_daily)} stocks (from {len(valid_b100)} BIST 100), {len(d_idx)} days ({d_idx.min().date()} -> {d_idx.max().date()})")
    macro_d, regime = build_macro_daily_v2(d_idx, warn_list)
    breadth, get_loo_sector = compute_bist100_breadth_and_peers(b100, d_idx, sec_map)

    daily_stocks = {}
    for s in s_daily:
        j = b100[s].join(macro_d, how="left").join(breadth, how="left").join(get_loo_sector(s), how="left")
        j["close_usd"] = j["close"] / j["usdtry"]
        j["ret_usd_1"] = np.log(j["close_usd"] / j["close_usd"].shift(1))
        j = add_technicals(j, mkt_ret_col="xu100_ret1", is_hourly=False)
        j["rel_sec_ret1"] = j["ret_1"] - j["sec_ret1"]
        j["rel_sec_ret5"] = j["ret_5"] - j["sec_ret5"]
        uvol = np.sqrt(j["ret_usd_1"].pow(2).ewm(span=20, adjust=False, min_periods=5).mean().clip(lower=1e-8)).shift(1)
        j["usd_ewma_vol_lag1"] = uvol
        j["z_ret_usd"] = (j["ret_usd_1"] / uvol.replace(0, np.nan)).clip(-5.0, 5.0)
        daily_stocks[s] = j

    return daily_stocks, d_idx, s_daily, s_hourly, name_map, sec_map, mcap_map, regime


def build_hourly_dataset(stocks_h: List[str], stock_sector: Dict[str, str], warn_list: List[str]):
    import yfinance as yf
    yfs = [f"{s}.IS" for s in stocks_h]
    cov_map = {"xu100": "XU100.IS", "usdtry": "TRY=X", "eurtry": "EURTRY=X", "vix": "^VIX", "gold": "GC=F", "brent": "BZ=F", "tur": "TUR"}
    raw_s = yf.download(yfs, period="180d", interval="60m", auto_adjust=True, progress=False, threads=True)
    if raw_s is None or len(raw_s) < 50:
        raise RuntimeError("Yahoo Finance returned insufficient 60m data")
    raw_c = yf.download(list(cov_map.values()), period="180d", interval="60m", auto_adjust=True, progress=False, threads=True)

    def _to_ist(idx):
        ts = pd.to_datetime(idx)
        return (ts.tz_localize("UTC") if ts.tz is None else ts).tz_convert("Europe/Istanbul")

    raw_s_idx = _to_ist(raw_s.index)
    is_multi = isinstance(raw_s.columns, pd.MultiIndex)
    frames, date_sets = {}, []
    for s in stocks_h:
        tk = f"{s}.IS"
        try:
            if is_multi:
                op, hi, lo, cl, vo = raw_s["Open"][tk], raw_s["High"][tk], raw_s["Low"][tk], raw_s["Close"][tk], raw_s["Volume"][tk]
            else:
                op, hi, lo, cl, vo = raw_s["Open"], raw_s["High"], raw_s["Low"], raw_s["Close"], raw_s["Volume"]
            df = pd.DataFrame({
                "open": op.values, "high": hi.values, "low": lo.values, "close": cl.values, "volume": vo.values,
            }, index=raw_s_idx).dropna(subset=["close"])
            df = df[df["close"] > 0]
            mins = df.index.hour * 60 + df.index.minute
            df = df[(mins >= 9 * 60 + 30) & (mins <= 18 * 60 + 30)]
            df = df[~df.index.duplicated(keep="last")].sort_index()
            if len(df) >= 200:
                frames[s] = df
                date_sets.append(set(df.index))
        except Exception:
            pass

    if not frames:
        raise RuntimeError("No valid hourly stock frames downloaded")

    cnt = Counter()
    for ds in date_sets:
        cnt.update(ds)
    common_idx = pd.DatetimeIndex(sorted([t for t, c in cnt.items() if c >= max(1, int(0.80 * len(frames)))]))

    cov_df = pd.DataFrame({"ts": common_idx}).sort_values("ts")
    if raw_c is not None and len(raw_c) > 0:
        c_idx = _to_ist(raw_c.index)
        c_multi = isinstance(raw_c.columns, pd.MultiIndex)
        for col, tk in cov_map.items():
            try:
                vals = raw_c["Close"][tk].values if c_multi else raw_c["Close"].values
                ser = pd.Series(vals, index=c_idx).dropna()
                ser = ser[~ser.index.duplicated(keep="last")].sort_index()
                tmp = pd.DataFrame({"ts": ser.index, col: ser.values}).sort_values("ts")
                cov_df = pd.merge_asof(cov_df, tmp, on="ts", direction="backward")
            except Exception:
                cov_df[col] = np.nan
    cov_df = cov_df.set_index("ts").ffill().bfill()
    for col in cov_map.keys():
        if col in cov_df.columns:
            cov_df[f"{col}_ret1"] = np.log(cov_df[col] / cov_df[col].shift(1))
    cov_df["vix_lvl"] = np.log(cov_df["vix"].clip(lower=1.0)) if "vix" in cov_df.columns else 0.0

    ts_s = pd.Series(common_idx, index=common_idx)
    hf = common_idx.hour + common_idx.minute / 60.0
    cov_df["hour_sin"] = np.sin(2 * np.pi * (hf - 10.0) / 8.5)
    cov_df["hour_cos"] = np.cos(2 * np.pi * (hf - 10.0) / 8.5)
    cov_df["dow_sin"] = np.sin(2 * np.pi * common_idx.dayofweek.values / 5.0)
    cov_df["dow_cos"] = np.cos(2 * np.pi * common_idx.dayofweek.values / 5.0)
    gap_h = ts_s.diff().dt.total_seconds().div(3600.0).fillna(1.0)
    cov_df["gap_hours_raw"] = gap_h.values
    cov_df["log_gap_hours"] = np.log1p(gap_h.clip(0.0, 200.0)).values
    d_only = common_idx.date
    is_open = np.zeros(len(common_idx))
    is_close = np.zeros(len(common_idx))
    is_open[0] = 1.0
    is_close[-1] = 1.0
    for i in range(1, len(common_idx)):
        if d_only[i] != d_only[i - 1]:
            is_open[i] = 1.0
            is_close[i - 1] = 1.0
    cov_df["is_open_bar"] = is_open
    cov_df["is_close_bar"] = is_close

    h_closes = pd.DataFrame({s: frames[s]["close"].reindex(common_idx).ffill().values for s in frames}, index=common_idx)
    h_rets = np.log(h_closes / h_closes.shift(1))
    cov_df["h_breadth_up"] = (h_rets > 0).mean(axis=1)
    cov_df["h_breadth_ew_ret1"] = h_rets.mean(axis=1)

    sec_m: Dict[str, List[str]] = {}
    for s in frames:
        sec_m.setdefault(stock_sector.get(s, "Diğer"), []).append(s)

    stocks_h = {}
    for s, df in frames.items():
        r = df.reindex(common_idx).copy()
        r["close"] = r["close"].ffill().bfill()
        for col in ["open", "high", "low"]:
            r[col] = r[col].fillna(r["close"])
        r["volume"] = r["volume"].fillna(0.0)
        j = r.join(cov_df, how="left")
        peers = [p for p in sec_m.get(stock_sector.get(s, "Diğer"), []) if p != s]
        if len(peers) >= 2:
            j["h_sec_ret1"] = h_rets[peers].mean(axis=1)
        elif len(frames) > 1:
            j["h_sec_ret1"] = h_rets[[p for p in frames if p != s]].mean(axis=1)
        else:
            j["h_sec_ret1"] = 0.0
        j = add_technicals(j, mkt_ret_col="xu100_ret1", is_hourly=True)
        j["h_rel_sec_ret1"] = j["ret_1"] - j["h_sec_ret1"]
        stocks_h[s] = j

    # Determine next valid BIST trading bar (Mon-Fri, observed min..max bar hour)
    last_ts = common_idx[-1]
    min_h_obs = int(pd.Series(common_idx).dt.hour.min())
    max_h_obs = int(pd.Series(common_idx).dt.hour.max())
    min_m_obs = int(pd.Series(common_idx[common_idx.hour == min_h_obs]).dt.minute.mode().iloc[0])
    if last_ts.hour < max_h_obs:
        next_ts = last_ts + pd.Timedelta(hours=1)
        next_is_open = 0.0
        next_is_close = 1.0 if next_ts.hour >= max_h_obs else 0.0
    else:
        nxt = (last_ts + pd.Timedelta(days=1)).replace(hour=min_h_obs, minute=min_m_obs, second=0, microsecond=0)
        while nxt.dayofweek >= 5:
            nxt += pd.Timedelta(days=1)
        next_ts = nxt
        next_is_open = 1.0
        next_is_close = 0.0

    nxt_gap_h = float((next_ts - last_ts).total_seconds() / 3600.0)
    nxt_hf = next_ts.hour + next_ts.minute / 60.0
    next_pf = {
        "hour_sin": float(np.sin(2 * np.pi * (nxt_hf - 10.0) / 8.5)),
        "hour_cos": float(np.cos(2 * np.pi * (nxt_hf - 10.0) / 8.5)),
        "dow_sin": float(np.sin(2 * np.pi * next_ts.dayofweek / 5.0)),
        "dow_cos": float(np.cos(2 * np.pi * next_ts.dayofweek / 5.0)),
        "log_gap_hours": float(np.log1p(np.clip(nxt_gap_h, 0.0, 200.0))),
        "is_open_bar": next_is_open,
        "is_close_bar": next_is_close,
    }
    meta = {
        "last_ts": last_ts,
        "next_ts": next_ts,
        "gap_hours": nxt_gap_h,
        "is_overnight": 1 if nxt_gap_h > 2.0 else 0,
        "next_pf": next_pf,
        "n_bars": len(common_idx),
    }
    log(f"Hourly universe: {len(stocks_h)} stocks, {len(common_idx)} bars | last={last_ts.strftime('%Y-%m-%d %H:%M')} -> next={next_ts.strftime('%Y-%m-%d %H:%M')} (overnight={meta['is_overnight']})")
    return stocks_h, common_idx, meta


# ----------------------------------------------------------------------
# Context builders & decoders (returning FULL horizon trajectories)
# ----------------------------------------------------------------------
def _build_ctx(df: pd.DataFrame, ctx_len: int, mode: str) -> Tuple[np.ndarray, dict]:
    sl = df.iloc[-ctx_len:]
    p0 = float(df["close"].iloc[-1])
    if mode == "price":
        return _clean(sl["close"].values, p0), {"p0": p0}
    if mode == "log_ret":
        return _clean(sl["ret_1"].values, 0.0), {"p0": p0}
    if mode == "vol_norm":
        vol = max(float(df["ewma_vol"].iloc[-1]) if np.isfinite(df["ewma_vol"].iloc[-1]) else 0.02, 1e-4)
        return _clean(sl["z_ret"].values, 0.0), {"p0": p0, "vol": vol}
    if mode == "usd_log_price":
        u0 = float(df["usdtry"].iloc[-1])
        return _clean(np.log(sl["close_usd"].clip(lower=1e-6).values), np.log(p0 / u0)), {"p0": p0, "u0": u0}
    raise ValueError(mode)


def _usd_drift_path(df: pd.DataFrame, H: int) -> np.ndarray:
    u = df["usdtry"].iloc[-64:].dropna().values
    if len(u) < 10:
        return np.zeros(H, dtype=np.float64)
    mu = float(np.mean(np.diff(np.log(u)))) * 0.75
    steps = np.arange(1, H + 1, dtype=np.float64)
    return np.clip(mu * steps, -0.15, 0.25)


def _decode_lr_path(q10_s: np.ndarray, q50_s: np.ndarray, q90_s: np.ndarray, mode: str, meta: dict, df: pd.DataFrame, H: int):
    """Return full (r10, r50, r90) log-return trajectories of length H relative to p0."""
    p0 = max(meta["p0"], 1e-6)
    q10_s = np.asarray(q10_s, dtype=np.float64)[:H]
    q50_s = np.asarray(q50_s, dtype=np.float64)[:H]
    q90_s = np.asarray(q90_s, dtype=np.float64)[:H]
    if mode == "price":
        r10 = np.log(np.clip(q10_s, 1e-4, None) / p0)
        r50 = np.log(np.clip(q50_s, 1e-4, None) / p0)
        r90 = np.log(np.clip(q90_s, 1e-4, None) / p0)
    elif mode in ("log_ret", "vol_norm"):
        scale = meta["vol"] if mode == "vol_norm" else 1.0
        s10, s50, s90 = q10_s * scale, q50_s * scale, q90_s * scale
        r50 = np.cumsum(s50)
        lo = np.sqrt(np.cumsum(np.maximum(s50 - s10, 0.0) ** 2))
        hi = np.sqrt(np.cumsum(np.maximum(s90 - s50, 0.0) ** 2))
        r10, r90 = r50 - lo, r50 + hi
    elif mode == "usd_log_price":
        ln = np.log(p0 / meta["u0"])
        ur = _usd_drift_path(df, H)
        r10 = q10_s - ln + ur
        r50 = q50_s - ln + ur
        r90 = q90_s - ln + ur
    else:
        raise ValueError(mode)
    r50 = np.clip(r50, -0.8, 0.8)
    r10 = np.clip(np.minimum(r10, r50), -0.8, 0.8)
    r90 = np.clip(np.maximum(r90, r50), -0.8, 0.8)
    return r10, r50, r90


def _future_daily_pf(last_date: pd.Timestamp, H: int) -> pd.DataFrame:
    bdays = pd.bdate_range(start=last_date + pd.Timedelta(days=1), periods=H)
    tmp = pd.DataFrame(index=bdays)
    tmp = add_calendar_cols(tmp)
    # Fix first gap day relative to actual last_date
    gap0 = max(0.0, float((bdays[0] - last_date).days - 1.0))
    tmp.iloc[0, tmp.columns.get_loc("log_gap_days")] = float(np.log1p(np.clip(gap0, 0.0, 15.0)))
    return tmp[DAILY_PF_COLS]


def _make_mv_groups(stocks: List[str], sec_map: Dict[str, str], max_sz: int = 10) -> List[List[str]]:
    by_sec: Dict[str, List[str]] = {}
    for s in stocks:
        by_sec.setdefault(sec_map.get(s, "Diğer"), []).append(s)
    groups: List[List[str]] = []
    small: List[str] = []
    for sec, members in sorted(by_sec.items()):
        if len(members) == 1:
            small.extend(members)
        else:
            for i in range(0, len(members), max_sz):
                chunk = members[i:i + max_sz]
                if len(chunk) == 1:
                    small.extend(chunk)
                else:
                    groups.append(chunk)
    for i in range(0, len(small), max_sz):
        groups.append(small[i:i + max_sz])
    return groups


# ----------------------------------------------------------------------
# Sequential model runners (predict ONLY latest cutoff -> return dict[sym] = (r10_arr, r50_arr, r90_arr))
# ----------------------------------------------------------------------
def run_tfm3_live(device: str, specs: List[dict], warn_list: List[str]) -> Dict[str, Dict[str, tuple]]:
    import torch
    from timesfm import TimesFM3Forecaster

    log(f"Loading TimesFM 3.0 on {device}...")
    t0 = time.time()
    tfm3 = TimesFM3Forecaster.from_pretrained("google/timesfm-3.0-pytorch", device=device)
    mega_batch = 64 if device == "cuda" else 16
    results: Dict[str, Dict[str, tuple]] = {}

    for sp in specs:
        hk = sp["hkey"]
        sd = sp["sd"]
        stocks = sp["stocks"]
        H = sp["H"]
        mode = sp["mode"]
        ctx_len = sp["ctx_len"]
        past_cols = [c for c in (sp.get("past_cols") or []) if c in sd[stocks[0]].columns]
        pf_cols = sp.get("pf_cols") or []
        pf_fut_df = sp["pf_fut_df"]
        out_h: Dict[str, tuple] = {}

        if sp.get("mv_groups"):
            for grp in sp["mv_groups"]:
                ctxs, metas = [], []
                for s in grp:
                    ctx, meta = _build_ctx(sd[s], ctx_len, mode)
                    ctxs.append(ctx)
                    metas.append(meta)
                ml = min(len(x) for x in ctxs)
                c2d = np.stack([x[-ml:] for x in ctxs], axis=0)
                if pf_cols:
                    pf_list = []
                    for col in pf_cols:
                        past_v = _clean(sd[grp[0]][col].iloc[-ml:].values, 0.0)
                        fut_v = _clean(pf_fut_df[col].values, 0.0)
                        pf_list.append(np.concatenate([past_v, fut_v]))
                    pf_arr = np.stack(pf_list, axis=0)
                else:
                    pf_arr = None
                out = tfm3.predict(context=c2d, horizon=H, past_future_covariates=pf_arr, return_quantiles=True, sort_quantiles=True)
                qa = out.quantiles
                for i, s in enumerate(grp):
                    out_h[s] = _decode_lr_path(qa[i, :, 0], qa[i, :, 4], qa[i, :, 8], mode, metas[i], sd[s], H)
        else:
            ctxs, metas, pl, fl = [], [], [], []
            for s in stocks:
                df = sd[s]
                ctx, meta = _build_ctx(df, ctx_len, mode)
                ctxs.append(ctx)
                metas.append(meta)
                if past_cols:
                    pl.append(np.stack([_clean(df[col].iloc[-ctx_len:].values, 0.0) for col in past_cols], axis=0))
                if pf_cols:
                    pf_arr = np.stack([
                        np.concatenate([_clean(df[col].iloc[-ctx_len:].values, 0.0), _clean(pf_fut_df[col].values, 0.0)])
                        for col in pf_cols
                    ], axis=0)
                    fl.append(pf_arr)
            for b0 in range(0, len(stocks), mega_batch):
                b1 = min(len(stocks), b0 + mega_batch)
                outs = list(tfm3.predict_batch(
                    contexts=ctxs[b0:b1], horizon=H,
                    past_only_covariates=pl[b0:b1] if past_cols else None,
                    past_future_covariates=fl[b0:b1] if pf_cols else None,
                    return_quantiles=True, sort_quantiles=True,
                ))
                for i, out in enumerate(outs):
                    s = stocks[b0 + i]
                    q = out.quantiles
                    out_h[s] = _decode_lr_path(q[:, 0], q[:, 4], q[:, 8], mode, metas[b0 + i], sd[s], H)
        results[hk] = out_h
        log(f"  TimesFM 3.0 [{hk}] done: {len(out_h)} stocks")

    log(f"TimesFM 3.0 finished in {time.time() - t0:.1f}s (RSS={peak_rss_mb()} MB)")
    del tfm3
    free_memory()
    return results


def run_chronos_live(model_id: str, is_c3: bool, device: str, specs: List[dict], warn_list: List[str]) -> Dict[str, Dict[str, tuple]]:
    import torch
    from chronos import Chronos2Pipeline, Chronos3Pipeline

    label = "Chronos-3-Base" if is_c3 else "Chronos-2"
    dtype = torch.bfloat16 if device == "cuda" else torch.float32
    log(f"Loading {label} ({model_id}) on {device} ({dtype})...")
    t0 = time.time()
    cls = Chronos3Pipeline if is_c3 else Chronos2Pipeline
    pipe = cls.from_pretrained(model_id, device_map=device, dtype=dtype)
    results: Dict[str, Dict[str, tuple]] = {}

    for sp in specs:
        hk = sp["hkey"]
        sd = sp["sd"]
        stocks = sp["stocks"]
        H = sp["H"]
        mode = sp["mode"]
        ctx_len = sp["ctx_len"]
        past_cols = [c for c in (sp.get("past_cols") or []) if c in sd[stocks[0]].columns]
        pf_cols = sp.get("pf_cols") or []
        pf_fut_df = sp["pf_fut_df"]
        extra_kw = {"clip_nonnegative": (mode == "price"), "snap_integers": False} if is_c3 else {}
        bs = len(stocks) if device == "cuda" else min(12, len(stocks))

        out_h: Dict[str, tuple] = {}
        for b0 in range(0, len(stocks), bs):
            chunk = stocks[b0:b0 + bs]
            inputs, metas = [], []
            for s in chunk:
                df = sd[s]
                ctx, meta = _build_ctx(df, ctx_len, mode)
                metas.append(meta)
                it = {"target": ctx}
                if past_cols or pf_cols:
                    pd_ = {col: _clean(df[col].iloc[-ctx_len:].values, 0.0) for col in past_cols}
                    if pf_cols:
                        fd_ = {}
                        for col in pf_cols:
                            pd_[col] = _clean(df[col].iloc[-ctx_len:].values, 0.0)
                            fd_[col] = _clean(pf_fut_df[col].values, 0.0)
                        it["future_covariates"] = fd_
                    it["past_covariates"] = pd_
                inputs.append(it)
            q_list, _ = pipe.predict_quantiles(
                inputs=inputs, prediction_length=H, quantile_levels=[0.1, 0.5, 0.9],
                batch_size=len(chunk), context_length=ctx_len,
                cross_learning=(len(chunk) >= 2), **extra_kw,
            )
            for i, s in enumerate(chunk):
                q = q_list[i].float().cpu().numpy()[0]
                out_h[s] = _decode_lr_path(q[:, 0], q[:, 1], q[:, 2], mode, metas[i], sd[s], H)
        results[hk] = out_h
        log(f"  {label} [{hk}] done: {len(out_h)} stocks")

    log(f"{label} finished in {time.time() - t0:.1f}s (RSS={peak_rss_mb()} MB)")
    del pipe
    free_memory()
    return results


def run_lgbm_live(sd: Dict[str, pd.DataFrame], stocks: List[str], H: int, feat_cols: List[str], train_win: int = 1500) -> Dict[str, tuple]:
    """Train LightGBM Quantile v2 strictly on historical rows (<= -1-H), n_jobs=1 (no OpenMP deadlock)."""
    import lightgbm as lgb

    t0 = time.time()
    parts = []
    need = list(dict.fromkeys(feat_cols + ["close", "ewma_vol"]))
    for si, s in enumerate(stocks):
        d = sd[s][[c for c in need if c in sd[s].columns]].copy()
        d = d.loc[:, ~d.columns.duplicated()]
        d["stock"] = s
        d["stock_id"] = si
        d["bar_idx"] = np.arange(len(d))
        den = (d["ewma_vol"].clip(lower=1e-4) * np.sqrt(H))
        d["denom"] = den
        d["y_z"] = (np.log(d["close"].shift(-H) / d["close"]) / den).clip(-5.0, 5.0)
        parts.append(d)
    panel = pd.concat(parts, axis=0, ignore_index=True)
    use_f = [c for c in feat_cols if c in panel.columns] + ["stock_id"]
    c = int(panel["bar_idx"].max())
    max_tr = c - H
    min_tr = max(0, max_tr - train_win)
    tr = panel[(panel["bar_idx"] >= min_tr) & (panel["bar_idx"] <= max_tr)].dropna(subset=["y_z"])
    te = panel[panel["bar_idx"] == c]

    out: Dict[str, tuple] = {}
    if len(tr) < 150:
        for _, row in te.iterrows():
            hw = Z80 * float(row["denom"])
            out[row["stock"]] = (np.array([-hw]), np.array([0.0]), np.array([hw]))
        return out

    X_tr = tr[use_f].replace([np.inf, -np.inf], np.nan).fillna(0.0).values
    y_tr = tr["y_z"].values
    X_te = te[use_f].replace([np.inf, -np.inf], np.nan).fillna(0.0).values
    models = {}
    for q in [0.1, 0.5, 0.9]:
        m = lgb.LGBMRegressor(
            objective="quantile", alpha=q, n_estimators=120, learning_rate=0.04,
            num_leaves=15, min_child_samples=40, subsample=0.8, colsample_bytree=0.8,
            reg_alpha=1.0, reg_lambda=5.0, random_state=42, n_jobs=1, verbose=-1,
        )
        m.fit(X_tr, y_tr)
        models[q] = m
    p10, p50, p90 = models[0.1].predict(X_te), models[0.5].predict(X_te), models[0.9].predict(X_te)
    for i, (_, row) in enumerate(te.iterrows()):
        den = float(row["denom"])
        r10, r50, r90 = sorted([float(np.clip(x * den, -0.5, 0.5)) for x in (p10[i], p50[i], p90[i])])
        out[row["stock"]] = (np.array([r10]), np.array([r50]), np.array([r90]))
    log(f"  LightGBM_Q_v2 [H={H}] done: {len(out)} stocks in {time.time() - t0:.1f}s")
    return out


# ----------------------------------------------------------------------
# Live OOS scoreboard, causal inverse-Pinball weights, and Damped ACI
# ----------------------------------------------------------------------
def load_hist(path: Path) -> dict:
    if path.exists():
        try:
            d = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(d, dict) and "snapshots" in d:
                return d
        except Exception:
            pass
    return {
        "snapshots": [],
        "scores": {"1h": [], "1d": [], "1m": []},
        "aci": {
            "1d": {"a_lo": 0.10, "a_hi": 0.10, "past_lo": [], "past_hi": []},
            "1m": {"a_lo": 0.10, "a_hi": 0.10, "past_lo": [], "past_hi": []},
            "1h_intra": {"a_lo": 0.10, "a_hi": 0.10, "past_lo": [], "past_hi": []},
            "1h_over": {"a_lo": 0.10, "a_hi": 0.10, "past_lo": [], "past_hi": []},
        },
    }


def score_matured(hist: dict, daily_stocks: dict, hourly_stocks: Optional[dict], d_idx: pd.DatetimeIndex, h_idx: Optional[pd.DatetimeIndex], sec_map: Optional[Dict[str, str]] = None) -> None:
    d_last = d_idx.max().strftime("%Y-%m-%d")
    h_last = h_idx.max().strftime("%Y-%m-%d %H:%M") if h_idx is not None else None

    for snap in hist.get("snapshots", []):
        if snap.get("scored"):
            continue
        hk = snap.get("h")
        td = snap.get("target_date")
        if hk in ("1d", "1m") and td <= d_last:
            src_dict = daily_stocks
            ts_lookup = pd.Timestamp(td)
        elif hk == "1h" and h_last is not None and td <= h_last:
            src_dict = hourly_stocks or {}
            ts_lookup = pd.Timestamp(td)
        else:
            continue

        aci_key = hk if hk != "1h" else ("1h_over" if snap.get("is_overnight") else "1h_intra")
        aci = hist["aci"].setdefault(aci_key, {"a_lo": 0.10, "a_hi": 0.10, "past_lo": [], "past_hi": []})
        errs_lo, errs_hi = [], []

        for sym, rec in snap.get("preds", {}).items():
            df_s = src_dict.get(sym)
            if df_s is None or df_s.empty:
                continue
            # First observed close on or after target timestamp
            if hk == "1h":
                idx_naive = df_s.index.tz_localize(None) if df_s.index.tz is not None else df_s.index
                pos = idx_naive.searchsorted(ts_lookup)
            else:
                pos = df_s.index.searchsorted(ts_lookup)
            if pos >= len(df_s):
                continue
            p_act = float(df_s["close"].iloc[pos])
            p0 = float(rec["p0"])
            if p0 <= 0 or p_act <= 0:
                continue
            y = math.log(p_act / p0)
            q10, q50, q90 = rec["ens"]
            r10, r50, r90 = math.log(max(q10, 1e-6) / p0), math.log(max(q50, 1e-6) / p0), math.log(max(q90, 1e-6) / p0)
            pb_ens = float((pinball_loss(y, r10, 0.1) + pinball_loss(y, r50, 0.5) + pinball_loss(y, r90, 0.9)) / 3.0)
            pb_m = {}
            for mn, mv in rec.get("m", {}).items():
                mr10, mr50, mr90 = math.log(max(mv[0], 1e-6) / p0), math.log(max(mv[1], 1e-6) / p0), math.log(max(mv[2], 1e-6) / p0)
                pb_m[mn] = _sf((pinball_loss(y, mr10, 0.1) + pinball_loss(y, mr50, 0.5) + pinball_loss(y, mr90, 0.9)) / 3.0, 6)
            cov = 1 if (q10 <= p_act <= q90) else 0
            hit = (1 if (r50 * y > 0) else 0) if (abs(r50) > 1e-9 and abs(y) > 1e-9) else None
            # Naive drift=0 pinball using stock's actual horizon volatility for exact benchmark parity
            sig = float(rec.get("sig") or (0.02 * math.sqrt(21.0 if hk == "1m" else 1.0)))
            pb_naive = float((pinball_loss(y, -sig * Z80, 0.1) + pinball_loss(y, 0.0, 0.5) + pinball_loss(y, sig * Z80, 0.9)) / 3.0)
            hist["scores"].setdefault(hk, []).append({
                "d": td, "s": sym, "sec": (sec_map.get(sym, "Diğer") if sec_map else "Diğer"),
                "pb": _sf(pb_ens, 6), "pb_n": _sf(pb_naive, 6),
                "pb_m": pb_m, "cov": cov, "hit": hit, "ae": _sf(abs(y - r50), 6), "ae_n": _sf(abs(y), 6),
            })
            lo_s = max(r50 - r10, 1e-5)
            hi_s = max(r90 - r50, 1e-5)
            sl = (r10 - y) / lo_s
            sh = (y - r90) / hi_s
            aci["past_lo"].append(_sf(sl, 4))
            aci["past_hi"].append(_sf(sh, 4))
            errs_lo.append(1.0 if sl > 0.0 else 0.0)
            errs_hi.append(1.0 if sh > 0.0 else 0.0)

        if errs_lo:
            gamma = 0.04 if hk == "1h" else 0.025
            aci["a_lo"] = _sf(np.clip(aci["a_lo"] + gamma * (0.10 - float(np.mean(errs_lo))), 0.02, 0.30), 4)
            aci["a_hi"] = _sf(np.clip(aci["a_hi"] + gamma * (0.10 - float(np.mean(errs_hi))), 0.02, 0.30), 4)
            aci["past_lo"] = aci["past_lo"][-400:]
            aci["past_hi"] = aci["past_hi"][-400:]
        snap["scored"] = True

    # Bound score history & snapshots cleanly
    for hk in ("1h", "1d", "1m"):
        hist["scores"][hk] = hist["scores"].get(hk, [])[-3000:]
    # Keep up to 30 snapshots per horizon (max 60 total keeping newest + unscored)
    snaps = hist.get("snapshots", [])
    kept = []
    for hk in ("1h", "1d", "1m"):
        sub = [x for x in snaps if x.get("h") == hk]
        unscored = [x for x in sub if not x.get("scored")]
        scored = [x for x in sub if x.get("scored")][-10:]
        kept.extend((unscored + scored)[-25:])
    hist["snapshots"] = kept[-60:]


def get_aci_mults(hist: dict, aci_key: str) -> Tuple[float, float]:
    aci = hist.get("aci", {}).get(aci_key, {})
    plo = aci.get("past_lo", [])
    phi = aci.get("past_hi", [])
    if aci_key == "1h_over":
        wu, cl = 15, (0.90, 2.60)
    elif aci_key == "1h_intra":
        wu, cl = 40, (0.65, 1.25)
    else:
        wu, cl = 50, (0.78, 1.32)
    if len(plo) < wu or len(phi) < wu:
        return 1.0, 1.0
    ql = float(np.quantile(plo[-400:], np.clip(1.0 - float(aci.get("a_lo", 0.10)), 0.55, 0.98)))
    qh = float(np.quantile(phi[-400:], np.clip(1.0 - float(aci.get("a_hi", 0.10)), 0.55, 0.98)))
    return float(np.clip(1.0 + ql, cl[0], cl[1])), float(np.clip(1.0 + qh, cl[0], cl[1]))


def compute_weights(hist: dict, hk: str, active_models: List[str]) -> Dict[str, float]:
    warmup = 50 if hk in ("1h", "1d") else 100
    sc = [x for x in hist.get("scores", {}).get(hk, []) if all(m in (x.get("pb_m") or {}) and x["pb_m"][m] is not None for m in active_models)]
    if len(sc) >= warmup and len(active_models) >= 2:
        mpb = np.array([np.mean([x["pb_m"][m] for x in sc[-500:]]) for m in active_models], dtype=np.float64)
        inv = (mpb.min() / np.maximum(mpb, 1e-8)) ** 4.0
        w = inv / inv.sum()
        w = np.clip(w, 0.10, 0.55)
        w = w / w.sum()
        return {active_models[i]: round(float(w[i]), 4) for i in range(len(active_models))}
    base = {m: DEFAULT_WEIGHTS[hk].get(m, 0.25) for m in active_models}
    tot = sum(base.values()) or 1.0
    return {m: round(v / tot, 4) for m, v in base.items()}


def compute_sector_reliability(hist: dict, sec_map: Dict[str, str], s_daily: List[str], asof_daily: str) -> dict:
    """Empirical Bayes end-of-day sector reliability blending v2 prior with matured live 1M (w=1.0) & 1D (w=0.35) scores."""
    all_secs = sorted(set(SECTOR_RELIABILITY_PRIOR.keys()) | {sec_map.get(s, "Diğer") for s in s_daily})
    sc_1m = hist.get("scores", {}).get("1m", [])
    sc_1d = hist.get("scores", {}).get("1d", [])
    default_prior = SECTOR_RELIABILITY_PRIOR["Diğer"]
    out = {}

    for sec in all_secs:
        n_stocks = sum(1 for s in s_daily if sec_map.get(s, "Diğer") == sec)
        in_prior = sec in SECTOR_RELIABILITY_PRIOR
        prior = SECTOR_RELIABILITY_PRIOR[sec] if in_prior else default_prior
        prior_pb = float(prior["pb_skill_1m"])
        prior_hit = float(prior["hit_1m"])
        n0 = 60.0 if in_prior else 25.0

        pb_m_sum = 0.0
        pb_n_sum = 0.0
        hit_w_sum = 0.0
        hit_sum = 0.0
        n_live_1m = 0
        n_live_1d = 0

        for x in sc_1m:
            xsec = x.get("sec") or sec_map.get(x.get("s"), "Diğer")
            if xsec != sec or x.get("pb") is None or x.get("pb_n") is None:
                continue
            pb_m_sum += 1.0 * float(x["pb"])
            pb_n_sum += 1.0 * float(x["pb_n"])
            if x.get("hit") is not None:
                hit_w_sum += 1.0
                hit_sum += 1.0 * float(x["hit"])
            n_live_1m += 1

        for x in sc_1d:
            xsec = x.get("sec") or sec_map.get(x.get("s"), "Diğer")
            if xsec != sec or x.get("pb") is None or x.get("pb_n") is None:
                continue
            pb_m_sum += 0.35 * float(x["pb"])
            pb_n_sum += 0.35 * float(x["pb_n"])
            if x.get("hit") is not None:
                hit_w_sum += 0.35
                hit_sum += 0.35 * float(x["hit"])
            n_live_1d += 1

        n_live = n_live_1m + n_live_1d
        n_eff = n_live_1m + 0.35 * n_live_1d

        if n_eff > 0.0:
            live_pb = float(np.clip((1.0 - pb_m_sum / max(pb_n_sum, 1e-8)) * 100.0, -25.0, 25.0))
            live_hit = float((hit_sum / hit_w_sum) * 100.0) if hit_w_sum > 0.0 else prior_hit
            w_live = float(n_eff / (n_eff + n0))
            blended_pb = (1.0 - w_live) * prior_pb + w_live * live_pb
            blended_hit = (1.0 - w_live) * prior_hit + w_live * live_hit
        else:
            live_pb = None
            live_hit = None
            w_live = 0.0
            blended_pb = prior_pb
            blended_hit = prior_hit

        tier = "high" if blended_pb >= 2.5 else ("low" if blended_pb <= -3.0 else "med")
        source = "v2_prior" if n_eff == 0.0 else ("live" if w_live >= 0.70 else "blended")

        out[sec] = {
            "tier": tier,
            "pb_skill_1m": _sf(blended_pb, 2),
            "hit_1m": _sf(blended_hit, 1),
            "prior_pb": _sf(prior_pb, 2),
            "live_pb": _sf(live_pb, 2) if live_pb is not None else None,
            "live_hit": _sf(live_hit, 1) if live_hit is not None else None,
            "n_stocks": int(n_stocks or prior.get("n_stocks", 0)),
            "n_live": int(n_live),
            "n_live_1d": int(n_live_1d),
            "n_live_1m": int(n_live_1m),
            "w_live": _sf(w_live, 3),
            "source": source,
            "updated_date": asof_daily,
        }
    return out


def summarize_live_score(hist: dict) -> dict:
    out = {}
    for hk in ("1h", "1d", "1m"):
        sc = hist.get("scores", {}).get(hk, [])
        if not sc:
            out[hk] = {"n": 0, "pb_skill_pct": None, "mae_skill_pct": None, "hit_pct": None, "cov80_pct": None}
            continue
        pb_m = float(np.mean([x["pb"] for x in sc]))
        pb_n = float(np.mean([x["pb_n"] for x in sc]))
        ae_m = float(np.mean([x["ae"] for x in sc]))
        ae_n = float(np.mean([x["ae_n"] for x in sc]))
        hits = [x["hit"] for x in sc if x.get("hit") is not None]
        out[hk] = {
            "n": len(sc),
            "pb_skill_pct": _sf((1.0 - pb_m / max(pb_n, 1e-8)) * 100.0, 2),
            "mae_skill_pct": _sf((1.0 - ae_m / max(ae_n, 1e-8)) * 100.0, 2),
            "hit_pct": _sf(np.mean(hits) * 100.0, 1) if hits else None,
            "cov80_pct": _sf(np.mean([x["cov"] for x in sc]) * 100.0, 1),
        }
    return out


# ----------------------------------------------------------------------
# Ensemble builder & JSON serializer
# ----------------------------------------------------------------------
def blend_stock_horizon(model_paths: Dict[str, tuple], weights: Dict[str, float], p0: float, ml: float, mh: float,
                        sample_dates: Optional[List[str]] = None) -> dict:
    active = [m for m in model_paths if m in weights]
    wtot = sum(weights[m] for m in active) or 1.0
    w = {m: weights[m] / wtot for m in active}

    r10_f = sum(w[m] * float(model_paths[m][0][-1]) for m in active)
    r50_f = sum(w[m] * float(model_paths[m][1][-1]) for m in active)
    r90_f = sum(w[m] * float(model_paths[m][2][-1]) for m in active)
    lo_s = max(r50_f - r10_f, 1e-5)
    hi_s = max(r90_f - r50_f, 1e-5)
    q10 = float(p0 * math.exp(np.clip(r50_f - lo_s * ml, -0.8, 0.8)))
    q50 = float(p0 * math.exp(np.clip(r50_f, -0.8, 0.8)))
    q90 = float(p0 * math.exp(np.clip(r50_f + hi_s * mh, -0.8, 0.8)))

    m_dict = {}
    for m in active:
        mp10 = float(p0 * math.exp(np.clip(float(model_paths[m][0][-1]), -0.8, 0.8)))
        mp50 = float(p0 * math.exp(np.clip(float(model_paths[m][1][-1]), -0.8, 0.8)))
        mp90 = float(p0 * math.exp(np.clip(float(model_paths[m][2][-1]), -0.8, 0.8)))
        m_dict[m] = [_sf(mp10, 2), _sf(mp50, 2), _sf(mp90, 2)]

    # Consensus: count of models with positive P50 return (> +0.01%)
    n_up = sum(1 for m in active if float(model_paths[m][1][-1]) > 0.0001)
    n_dn = sum(1 for m in active if float(model_paths[m][1][-1]) < -0.0001)
    n_tot = len(active)
    dir_lbl = "up" if n_up == n_tot else ("dn" if n_dn == n_tot else "mix")

    res = {
        "q10": _sf(q10, 2), "q50": _sf(q50, 2), "q90": _sf(q90, 2),
        "exp_pct": _sf((q50 / p0 - 1.0) * 100.0, 2),
        "width_pct": _sf(((q90 - q10) / p0) * 100.0, 2),
        "cons": f"{max(n_up, n_dn)}/{n_tot}",
        "cons_dir": dir_lbl,
        "cons_up": n_up,
        "cons_dn": n_dn,
        "cons_n": n_tot,
        "m": m_dict,
    }

    if sample_dates is not None:
        # 5-point probabilistic fan cone at +1, +5, +10, +15, +21 trading days
        pts_idx = [0, 4, 9, 14, 20]
        # Exclude single-step models (if any) from path cone
        path_models = [m for m in active if len(model_paths[m][0]) >= 21]
        pwt = sum(weights[m] for m in path_models) or 1.0
        path = []
        for idx, dt_str in zip(pts_idx, sample_dates):
            pr10 = sum((weights[m] / pwt) * float(model_paths[m][0][idx]) for m in path_models)
            pr50 = sum((weights[m] / pwt) * float(model_paths[m][1][idx]) for m in path_models)
            pr90 = sum((weights[m] / pwt) * float(model_paths[m][2][idx]) for m in path_models)
            pl = max(pr50 - pr10, 1e-5)
            ph = max(pr90 - pr50, 1e-5)
            pq10 = float(p0 * math.exp(np.clip(pr50 - pl * ml, -0.8, 0.8)))
            pq50 = float(p0 * math.exp(np.clip(pr50, -0.8, 0.8)))
            pq90 = float(p0 * math.exp(np.clip(pr50 + ph * mh, -0.8, 0.8)))
            path.append([dt_str, _sf(pq10, 2), _sf(pq50, 2), _sf(pq90, 2)])
        res["path"] = path
    return res


def main():
    ap = argparse.ArgumentParser(description="Ağababa Terminal BIST AI Forecaster")
    ap.add_argument("--horizons", default="all", help="1d,1m | 1h | all")
    ap.add_argument("--n-stocks", type=int, default=50)
    ap.add_argument("--n-hourly", type=int, default=25)
    ap.add_argument("--device", default="auto", choices=["auto", "cpu", "cuda"])
    ap.add_argument("--max-stocks-test", type=int, default=None)
    ap.add_argument("--out", default=str(REPO_DATA / "ai_fcst.json"))
    ap.add_argument("--hist", default=str(REPO_DATA / "ai_fcst_hist.json"))
    args = ap.parse_args()

    t_start = time.time()
    req_h = {"1h", "1d", "1m"} if args.horizons == "all" else {x.strip().lower() for x in args.horizons.split(",") if x.strip()}
    device = resolve_device(args.device)
    if device == "cpu":
        try:
            import torch
            torch.set_num_threads(min(4, os.cpu_count() or 2))
        except Exception:
            pass

    n_daily = args.max_stocks_test or args.n_stocks
    n_hourly = args.max_stocks_test or args.n_hourly
    out_path = Path(args.out)
    hist_path = Path(args.hist)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    hist_path.parent.mkdir(parents=True, exist_ok=True)

    warn_list: List[str] = []
    log(f"Starting aifcst.py | horizons={sorted(req_h)} | device={device} | n_daily={n_daily} | n_hourly={n_hourly}")

    # Load existing output for partial-horizon merging
    existing = {}
    if out_path.exists():
        try:
            existing = json.loads(out_path.read_text(encoding="utf-8"))
        except Exception:
            existing = {}

    hist = load_hist(hist_path)

    # Always load daily dataset (provides metadata, macro regime, and matured-score reference)
    daily_stocks, d_idx, s_daily, s_hourly_sel, name_map, sec_map, mcap_map, regime = build_daily_dataset(n_daily, n_hourly, warn_list)
    d_last = d_idx.max()

    hourly_stocks, h_idx, h_meta = None, None, None
    if "1h" in req_h:
        try:
            hourly_stocks, h_idx, h_meta = build_hourly_dataset(s_hourly_sel, sec_map, warn_list)
        except Exception as e:
            warn_list.append(f"1H data load failed: {e}")
            log(f"WARN: 1H data load failed: {e}")
            req_h.discard("1h")

    # Score any previously saved snapshots that have now matured
    score_matured(hist, daily_stocks, hourly_stocks, d_idx, h_idx, sec_map=sec_map)

    # Build specs per model family
    pf_1d = _future_daily_pf(d_last, 1) if "1d" in req_h else None
    pf_1m = _future_daily_pf(d_last, 21) if "1m" in req_h else None
    pf_1h = pd.DataFrame([h_meta["next_pf"]], columns=HOURLY_PF_COLS) if ("1h" in req_h and h_meta) else None
    s_hourly = list(hourly_stocks.keys()) if hourly_stocks else []
    mv_groups_1m = _make_mv_groups(s_daily, sec_map, max_sz=10) if "1m" in req_h else None

    tfm3_specs, c2_specs, c3_specs = [], [], []
    if "1d" in req_h:
        tfm3_specs.append({"hkey": "1d", "sd": daily_stocks, "stocks": s_daily, "H": 1, "mode": "usd_log_price", "ctx_len": 256, "past_cols": DAILY_PAST_FULL, "pf_cols": DAILY_PF_COLS, "pf_fut_df": pf_1d})
        c2_specs.append({"hkey": "1d", "sd": daily_stocks, "stocks": s_daily, "H": 1, "mode": "vol_norm", "ctx_len": 256, "past_cols": DAILY_PAST_FULL, "pf_cols": DAILY_PF_COLS, "pf_fut_df": pf_1d})
        c3_specs.append({"hkey": "1d", "sd": daily_stocks, "stocks": s_daily, "H": 1, "mode": "vol_norm", "ctx_len": 256, "past_cols": DAILY_PAST_COMPACT, "pf_cols": DAILY_PF_COLS, "pf_fut_df": pf_1d})
    if "1m" in req_h:
        tfm3_specs.append({"hkey": "1m", "sd": daily_stocks, "stocks": s_daily, "H": 21, "mode": "price", "ctx_len": 400, "mv_groups": mv_groups_1m, "pf_cols": DAILY_PF_COLS, "pf_fut_df": pf_1m})
        c2_specs.append({"hkey": "1m", "sd": daily_stocks, "stocks": s_daily, "H": 21, "mode": "price", "ctx_len": 400, "past_cols": DAILY_PAST_FULL, "pf_cols": DAILY_PF_COLS, "pf_fut_df": pf_1m})
        c3_specs.append({"hkey": "1m", "sd": daily_stocks, "stocks": s_daily, "H": 21, "mode": "price", "ctx_len": 400, "past_cols": DAILY_PAST_COMPACT, "pf_cols": DAILY_PF_COLS, "pf_fut_df": pf_1m})
    if "1h" in req_h and h_meta:
        tfm3_specs.append({"hkey": "1h", "sd": hourly_stocks, "stocks": s_hourly, "H": 1, "mode": "log_ret", "ctx_len": 400, "past_cols": HOURLY_PAST_FULL, "pf_cols": HOURLY_PF_COLS, "pf_fut_df": pf_1h})
        c2_specs.append({"hkey": "1h", "sd": hourly_stocks, "stocks": s_hourly, "H": 1, "mode": "log_ret", "ctx_len": 256, "past_cols": HOURLY_PAST_FULL, "pf_cols": HOURLY_PF_COLS, "pf_fut_df": pf_1h})
        c3_specs.append({"hkey": "1h", "sd": hourly_stocks, "stocks": s_hourly, "H": 1, "mode": "log_ret", "ctx_len": 256, "past_cols": HOURLY_PAST_COMPACT, "pf_cols": HOURLY_PF_COLS, "pf_fut_df": pf_1h})

    # Sequential low-RAM inference
    preds_by_h: Dict[str, Dict[str, Dict[str, tuple]]] = {h: {} for h in req_h}
    models_ran: List[str] = []

    if tfm3_specs:
        try:
            r_tfm = run_tfm3_live(device, tfm3_specs, warn_list)
            for h, d in r_tfm.items():
                preds_by_h[h]["TFM3"] = d
            models_ran.append("TFM3")
        except Exception as e:
            warn_list.append(f"TimesFM 3.0 failed: {e}")
            log(f"WARN: TimesFM 3.0 failed: {e}")

    if c2_specs:
        try:
            r_c2 = run_chronos_live("amazon/chronos-2", False, device, c2_specs, warn_list)
            for h, d in r_c2.items():
                preds_by_h[h]["C2"] = d
            models_ran.append("C2")
        except Exception as e:
            warn_list.append(f"Chronos-2 failed: {e}")
            log(f"WARN: Chronos-2 failed: {e}")

    if c3_specs:
        try:
            r_c3 = run_chronos_live("amazon/chronos-3-base", True, device, c3_specs, warn_list)
            for h, d in r_c3.items():
                preds_by_h[h]["C3"] = d
            models_ran.append("C3")
        except Exception as e:
            warn_list.append(f"Chronos-3-Base failed: {e}")
            log(f"WARN: Chronos-3-Base failed: {e}")

    # LightGBM ONLY on 1D and 1H (excluded from 1M by empirical v2 evidence)
    if "1d" in req_h:
        try:
            preds_by_h["1d"]["LGBM"] = run_lgbm_live(daily_stocks, s_daily, 1, DAILY_PAST_FULL)
            if "LGBM" not in models_ran:
                models_ran.append("LGBM")
        except Exception as e:
            warn_list.append(f"LightGBM 1D failed: {e}")
            log(f"WARN: LightGBM 1D failed: {e}")
    if "1h" in req_h and hourly_stocks:
        try:
            preds_by_h["1h"]["LGBM"] = run_lgbm_live(hourly_stocks, s_hourly, 1, HOURLY_PAST_FULL)
            if "LGBM" not in models_ran:
                models_ran.append("LGBM")
        except Exception as e:
            warn_list.append(f"LightGBM 1H failed: {e}")
            log(f"WARN: LightGBM 1H failed: {e}")

    if not models_ran:
        raise RuntimeError(f"All models failed! Warnings: {warn_list}")

    # Assemble weights, ACI mults, snapshots & merged stock records
    weights_out = dict(existing.get("weights") or {})
    aci_out = dict(existing.get("aci") or {})
    stocks_out = dict(existing.get("stocks") or {})
    path_dates_1m = [pf_1m.index[i].strftime("%Y-%m-%d") for i in [0, 4, 9, 14, 20]] if pf_1m is not None else None

    for h in ("1h", "1d", "1m"):
        if h not in req_h or not preds_by_h.get(h):
            continue
        active_m = list(preds_by_h[h].keys())
        w_h = compute_weights(hist, h, active_m)
        weights_out[h] = w_h
        if h == "1h" and h_meta:
            aci_key = "1h_over" if h_meta["is_overnight"] else "1h_intra"
            ml, mh = get_aci_mults(hist, aci_key)
            aci_out[h] = {"mode": "regime_damped", "is_overnight": h_meta["is_overnight"], "ml": _sf(ml, 3), "mh": _sf(mh, 3)}
            sd_ref, stock_list = hourly_stocks, s_hourly
            asof_h = h_meta["last_ts"].strftime("%Y-%m-%d %H:%M")
            target_h = h_meta["next_ts"].strftime("%Y-%m-%d %H:%M")
        elif h == "1d":
            ml, mh = get_aci_mults(hist, "1d")
            aci_out[h] = {"mode": "damped_asym", "ml": _sf(ml, 3), "mh": _sf(mh, 3)}
            sd_ref, stock_list = daily_stocks, s_daily
            asof_h = d_last.strftime("%Y-%m-%d")
            target_h = pf_1d.index[0].strftime("%Y-%m-%d")
        else:
            ml, mh = get_aci_mults(hist, "1m")
            aci_out[h] = {"mode": "damped_asym", "ml": _sf(ml, 3), "mh": _sf(mh, 3)}
            sd_ref, stock_list = daily_stocks, s_daily
            asof_h = d_last.strftime("%Y-%m-%d")
            target_h = pf_1m.index[-1].strftime("%Y-%m-%d")

        snap_preds = {}
        for s in stock_list:
            p0 = float(sd_ref[s]["close"].iloc[-1])
            mpaths = {m: preds_by_h[h][m][s] for m in active_m if s in preds_by_h[h][m]}
            if not mpaths:
                continue
            blended = blend_stock_horizon(mpaths, w_h, p0, ml, mh, sample_dates=(path_dates_1m if h == "1m" else None))
            if h == "1h" and h_meta:
                blended["is_overnight"] = h_meta["is_overnight"]
                blended["target_ts"] = target_h
            elif h == "1d":
                blended["target_date"] = target_h
            else:
                blended["target_date"] = target_h

            rec = stocks_out.setdefault(s, {
                "n": name_map.get(s, s),
                "sec": sec_map.get(s, "Diğer"),
                "mcap": _sf(mcap_map.get(s, 0.0) / 1e9, 2),
                "px": _sf(float(daily_stocks[s]["close"].iloc[-1]), 2),
                "asof": d_last.strftime("%Y-%m-%d"),
            })
            if h in ("1d", "1m"):
                rec["px"] = _sf(p0, 2)
                rec["asof"] = d_last.strftime("%Y-%m-%d")
            rec[h] = blended
            h_val = 21.0 if h == "1m" else 1.0
            ev_last = float(sd_ref[s]["ewma_vol"].iloc[-1]) if ("ewma_vol" in sd_ref[s].columns and np.isfinite(sd_ref[s]["ewma_vol"].iloc[-1])) else 0.02
            sig_h = max(ev_last, 1e-4) * math.sqrt(h_val)
            snap_preds[s] = {"p0": _sf(p0, 3), "sig": _sf(sig_h, 5), "ens": [blended["q10"], blended["q50"], blended["q90"]], "m": blended["m"]}

        # Save snapshot only if not already recorded for (h, asof_h)
        if not any(x.get("h") == h and x.get("asof") == asof_h for x in hist["snapshots"]):
            hist["snapshots"].append({
                "h": h, "asof": asof_h, "target_date": target_h,
                "is_overnight": h_meta["is_overnight"] if (h == "1h" and h_meta) else 0,
                "scored": False, "preds": snap_preds,
            })

    # Update sector reliability ONLY on end-of-day runs (1d/1m), keeping hourly runs stable
    if "1d" in req_h or "1m" in req_h or not existing.get("sector_reliability"):
        sector_rel_out = compute_sector_reliability(hist, sec_map, s_daily, d_last.strftime("%Y-%m-%d"))
    else:
        sector_rel_out = existing["sector_reliability"]

    # Build final payload
    out_payload = {
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "device": device,
        "runtime_sec": round(time.time() - t_start, 1),
        "peak_rss_mb": peak_rss_mb(),
        "asof_daily": d_last.strftime("%Y-%m-%d"),
        "asof_hourly": (h_meta["last_ts"].strftime("%Y-%m-%d %H:%M") if h_meta else existing.get("asof_hourly")),
        "next_hourly": (h_meta["next_ts"].strftime("%Y-%m-%d %H:%M") if h_meta else existing.get("next_hourly")),
        "n_stocks_daily": len(s_daily),
        "n_stocks_hourly": len(s_hourly) if h_meta else existing.get("n_stocks_hourly", 0),
        "models": {
            "TFM3": {"name": "Google TimesFM 3.0", "id": "google/timesfm-3.0-pytorch"},
            "C2": {"name": "Amazon Chronos-2", "id": "amazon/chronos-2"},
            "C3": {"name": "Amazon Chronos-3-Base", "id": "amazon/chronos-3-base"},
            "LGBM": {"name": "LightGBM Quantile v2", "id": "lightgbm-quantile", "note": "1S ve 1G dahil, 1A dışı"},
        },
        "models_active": models_ran,
        "regime": regime,
        "benchmark_v2": BENCHMARK_V2,
        "live_score": summarize_live_score(hist),
        "weights": weights_out,
        "aci": aci_out,
        "sector_reliability": sector_rel_out,
        "stocks": stocks_out,
        "warnings": warn_list[-20:],
    }

    out_path.write_text(json.dumps(out_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    hist_path.write_text(json.dumps(hist, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log(f"DONE in {out_payload['runtime_sec']}s | peak_rss={out_payload['peak_rss_mb']} MB | out={out_path} ({out_path.stat().st_size:,} B) | hist={hist_path} ({hist_path.stat().st_size:,} B)")
    if warn_list:
        log(f"Warnings ({len(warn_list)}): {warn_list}")


if __name__ == "__main__":
    main()
