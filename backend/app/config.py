"""Application configuration.

Central place for all tunable settings. Values can be overridden with
environment variables (e.g. DATA_FILE, DATABASE_URL) which makes the app
portable across local, Docker, and Fly.io without code changes.
"""
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/app/config.py -> project root is three levels up
PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "GSE17828 Transcriptome Explorer"

    # Data source: the bundled GEO matrix. Swappable via env var.
    data_file: Path = PROJECT_ROOT / "data" / "GSE17828_non-normalized_matrix.txt"

    # SQLite lives next to the data. Single-file DB = trivial to deploy.
    database_url: str = f"sqlite:///{PROJECT_ROOT / 'data' / 'gse17828.db'}"

    # Experiment groups. Kept in config so the biology is declared in one place.
    control_label: str = "Control"
    treatment_label: str = "miR-24"

    # Detection p-value at/under which a probe is considered reliably measured.
    detection_pval_threshold: float = 0.05

    # Where the built frontend lives (served as static files in production).
    static_dir: Path = PROJECT_ROOT / "backend" / "static"


settings = Settings()
