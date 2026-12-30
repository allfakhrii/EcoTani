from __future__ import annotations

from typing import Any


SUITABILITY_RANKS: dict[str, int] = {"S1": 4, "S2": 3, "S3": 2, "N": 1}
RANK_TO_SUITABILITY: dict[int, str] = {4: "S1", 3: "S2", 2: "S3", 1: "N"}
RATING_LABELS: dict[str, str] = {
    "S1": "S1 (Sangat Sesuai)",
    "S2": "S2 (Cukup Sesuai)",
    "S3": "S3 (Sesuai Marginal)",
    "N": "N (Tidak Sesuai)",
}

PARAMETER_WEIGHTS: dict[str, int] = {
    "temperatur": 20,
    "curah_hujan": 20,
    "ph_tanah": 20,
    "ketinggian": 10,
    "lereng": 10,
    "drainase": 10,
    "tekstur_tanah": 10,
}

REMEDIABLE_PARAMS = {"ph_tanah", "lereng", "drainase", "tekstur_tanah"}

DEFAULT_FERTILIZATION_CYCLE = [
    "Minggu ke-1: Pemupukan dasar dengan Pupuk Organik Kompos.",
    "Minggu ke-4: Pemupukan susulan pertama (urea/NPK untuk fase vegetatif).",
    "Minggu ke-8: Pemupukan susulan kedua (fase generatif/pembuahan).",
]


def normalize_parameter_name(param: str) -> str:
    if not param:
        return ""
    p = param.lower().strip()
    if p in {"suhu", "temperatur", "temperature"}:
        return "temperatur"
    if p in {"curah hujan", "curah_hujan", "precipitation"}:
        return "curah_hujan"
    if p in {"ph", "ph_tanah", "ph tanah"}:
        return "ph_tanah"
    if p in {"ketinggian", "elevation", "altitude"}:
        return "ketinggian"
    if p in {"lereng", "slope", "kemiringan"}:
        return "lereng"
    if p in {"drainase", "drainage"}:
        return "drainase"
    if p in {"tekstur_tanah", "tekstur", "tekstur tanah", "soil_texture"}:
        return "tekstur_tanah"
    return param


def parse_ph(ph_val: Any, default: float = 6.5) -> float:
    if ph_val is None or ph_val == "":
        return default
    if isinstance(ph_val, (int, float)):
        return float(ph_val)
    s = str(ph_val)
    if "< 5.5" in s:
        return 5.0
    if "5.5 - 6.5" in s:
        return 6.0
    if "6.5 - 7.5" in s:
        return 7.0
    if "> 7.5" in s:
        return 8.0
    try:
        return float(s)
    except ValueError:
        return default


def parse_slope(slope_val: Any, default: float = 2.0) -> float:
    if slope_val is None or slope_val == "":
        return default
    if isinstance(slope_val, (int, float)):
        return float(slope_val)
    s = str(slope_val)
    if "<3%" in s:
        return 1.5
    if "3-8%" in s:
        return 5.5
    if "8-16%" in s:
        return 12.0
    if ">16%" in s:
        return 20.0
    try:
        return float(s)
    except ValueError:
        return default


def _normalize_text_list(val: Any) -> list[str]:
    if isinstance(val, list):
        return [str(x).lower().strip() for x in val]
    if isinstance(val, str) and val.strip():
        return [x.lower().strip() for x in val.split(",")]
    return []


def evaluate_criterion_rating(parameter: str, val: Any, criterion: dict[str, Any]) -> str:
    if parameter in {"drainase", "tekstur_tanah"}:
        val_str = str(val).lower().strip()
        if val_str in _normalize_text_list(criterion.get("s1_text")):
            return "S1"
        if val_str in _normalize_text_list(criterion.get("s2_text")):
            return "S2"
        if val_str in _normalize_text_list(criterion.get("s3_text")):
            return "S3"
        return "N"

    num_val = float(val)

    def matches_range(lo: Any, hi: Any) -> bool:
        if lo is None or hi is None:
            return False
        return float(lo) <= num_val <= float(hi)

    if matches_range(criterion.get("s1_min"), criterion.get("s1_max")):
        return "S1"
    if matches_range(criterion.get("s2_min"), criterion.get("s2_max")):
        return "S2"
    if matches_range(criterion.get("s3_min"), criterion.get("s3_max")):
        return "S3"
    if all(
        criterion.get(k) is None
        for k in ("s1_min", "s1_max", "s2_min", "s2_max", "s3_min", "s3_max")
    ):
        return "S1"
    return "N"


def _resolve_land_parameter(
    parameter: str, lahan: dict[str, Any], criterion: dict[str, Any]
) -> tuple[Any, str, str, str, str]:
    s1_min = criterion.get("s1_min")
    s1_max = criterion.get("s1_max")
    s1_text = criterion.get("s1_text")
    ideal_text = ", ".join(s1_text) if isinstance(s1_text, list) else str(s1_text or "-")

    if parameter == "temperatur":
        suhu = lahan.get("suhu", 26.0)
        return suhu, "Suhu udara", " °C", f"{suhu} °C", f"{s1_min} - {s1_max} °C"
    if parameter == "curah_hujan":
        rain = lahan.get("curahHujan") if "curahHujan" in lahan else lahan.get("curah_hujan", 150.0)
        return rain, "Curah hujan", " mm/bln", f"{rain} mm/bln", f"{s1_min} - {s1_max} mm/bln"
    if parameter == "ketinggian":
        elev = lahan.get("ketinggian", 100)
        return elev, "Ketinggian lahan", " mdpl", f"{elev} mdpl", f"{s1_min} - {s1_max} mdpl"
    if parameter == "ph_tanah":
        raw_ph = lahan.get("pH", lahan.get("ph"))
        return (
            parse_ph(raw_ph),
            "Derajat keasaman pH",
            "",
            str(raw_ph) if raw_ph is not None else "6.5 (Netral)",
            f"{s1_min} - {s1_max}",
        )
    if parameter == "lereng":
        raw_slope = lahan.get("slope")
        ideal = "< 3%" if s1_max is not None and float(s1_max) <= 3 else f"{s1_min} - {s1_max}%"
        return (
            parse_slope(raw_slope),
            "Kemiringan lereng",
            "%",
            str(raw_slope) if raw_slope is not None else "Datar (<3%)",
            ideal,
        )
    if parameter == "drainase":
        drain = lahan.get("tipeDrainase") or lahan.get("tipe_drainase") or "Baik"
        return drain, "Tipe drainase", "", str(drain), ideal_text
    if parameter == "tekstur_tanah":
        soil = lahan.get("jenisTanah") or lahan.get("jenis_tanah") or "Lempung"
        return soil, "Tekstur jenis tanah", "", str(soil), ideal_text
    return None, "", "", "", ""


def evaluate_suitability_weighted(lahan: dict[str, Any], crop_db: dict[str, Any]) -> dict[str, Any]:
    kendala: list[str] = []
    details: list[dict[str, str]] = []
    crop_name = str(crop_db.get("nama", ""))
    kriteria_list = crop_db.get("kriteria_tanaman") or []

    total_weight = 0.0
    weighted_score = 0.0
    weighted_potential_score = 0.0

    for criterion in kriteria_list:
        parameter = normalize_parameter_name(str(criterion.get("parameter", "")))
        val, label, _unit, actual_str, ideal_str = _resolve_land_parameter(parameter, lahan, criterion)
        if val is None:
            continue

        rating = evaluate_criterion_rating(parameter, val, criterion)
        weight = float(PARAMETER_WEIGHTS.get(parameter, 10))
        total_weight += weight

        if rating == "S1":
            param_score = weight
        elif rating == "S2":
            param_score = weight * 0.8
            kendala.append(f"{label} cukup sesuai (S2). Aktifkan pemantauan.")
        elif rating == "S3":
            param_score = weight * 0.5
            kendala.append(f"{label} kurang optimal (S3/Marginal). Butuh mitigasi.")
        else:
            param_score = 0.0
            kendala.append(f"{label} tidak sesuai (N/Ekstrem). Berisiko tinggi.")

        weighted_score += param_score
        potential_score = param_score
        if rating in {"S3", "N"} and parameter in REMEDIABLE_PARAMS:
            potential_score = param_score + (weight - param_score) * 0.25
        weighted_potential_score += potential_score

        details.append(
            {
                "parameter": parameter,
                "label": label,
                "actual": actual_str,
                "ideal": ideal_str,
                "rating": rating,
            }
        )

    skor = round((weighted_score / total_weight) * 100) if total_weight > 0 else 100
    skor = max(0, min(100, skor))
    skor_potensial = round((weighted_potential_score / total_weight) * 100) if total_weight > 0 else 100
    skor_potensial = max(0, min(100, skor_potensial))

    water_daily = 5
    name_lower = crop_name.lower()
    if "padi" in name_lower:
        water_daily = 8
    elif any(k in name_lower for k in ("cabai", "bawang", "selada")):
        water_daily = 4
    elif any(k in name_lower for k in ("kaktus", "lidah buaya")):
        water_daily = 2

    if kendala:
        lines = ["Rekomendasi Langkah Mitigasi:"]
        joined = " ".join(kendala).lower()
        if "suhu" in joined:
            lines.append("- Suhu ekstrem: Gunakan naungan net/mulsa organik untuk mereduksi penguapan berlebih.")
        if "curah hujan" in joined:
            lines.append("- Curah hujan bermasalah: Buat tampungan air (embung) untuk kemarau, atau perluas drainase untuk musim basah.")
        if "keasaman" in joined or "ph" in joined:
            lines.append("- pH kurang netral: Taburkan kapur dolomit jika asam (pH rendah), atau belerang/pupuk organik jika basa.")
        if "lereng" in joined:
            lines.append("- Lereng curam: Terapkan metode terasering / sabuk gunung pada bedengan sawah.")
        if "drainase" in joined:
            lines.append("- Drainase terhambat: Tinggikan parit bedengan sawah (min. 30 cm) untuk melancarkan sirkulasi air.")
        if "tanah" in joined:
            lines.append("- Struktur tanah kurang ideal: Tambahkan kompos/amelioran organik guna gemburkan media tanam.")
        saran_mitigasi = "\n".join(lines) + "\n"
    else:
        saran_mitigasi = "Kondisi lahan sangat prima! Lanjutkan perawatan dasar sesuai dengan panduan siklus pemupukan."

    return {
        "layak": skor_potensial >= 50,
        "skor": skor,
        "skorPotensial": skor_potensial,
        "kendala": kendala,
        "siklusPemupukan": DEFAULT_FERTILIZATION_CYCLE,
        "kebutuhanAirDaily": water_daily,
        "saranMitigasi": saran_mitigasi,
        "details": details,
    }


def evaluate_suitability_limiting_factor(
    lahan: dict[str, Any], kriteria_list: list[dict[str, Any]]
) -> dict[str, Any]:
    min_rank = 4
    details: dict[str, dict[str, str]] = {}

    for criterion in kriteria_list:
        parameter = normalize_parameter_name(str(criterion.get("parameter", "")))
        val, _label, unit, _actual_str, _ideal_str = _resolve_land_parameter(parameter, lahan, criterion)
        if val is None:
            continue

        rating = evaluate_criterion_rating(parameter, val, criterion)
        rank = SUITABILITY_RANKS.get(rating, 1)
        if rank < min_rank:
            min_rank = rank

        details[parameter] = {
            "value": f"{val}{unit}",
            "rating": rating,
            "label": RATING_LABELS[rating],
        }

    overall_rating = RANK_TO_SUITABILITY.get(min_rank, "N")
    return {
        "class": overall_rating,
        "label": RATING_LABELS[overall_rating],
        "details": details,
    }
