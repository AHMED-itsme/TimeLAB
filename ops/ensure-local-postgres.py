import socket
import subprocess
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BIN_ROOT = ROOT / ".postgres-bin"
PG_BIN = BIN_ROOT / "pgsql" / "bin"
PG_DATA = ROOT / ".pgdata"
ZIP_PATH = BIN_ROOT / "pg16.zip"
PG_URL = "https://get.enterprisedb.com/postgresql/postgresql-16.6-1-windows-x64-binaries.zip"


def port_open(port: int = 5432) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(1.0)
        return s.connect_ex(("127.0.0.1", port)) == 0


def main() -> None:
    if port_open(5432):
        print("PostgreSQL is already listening on 127.0.0.1:5432")
        return

    BIN_ROOT.mkdir(parents=True, exist_ok=True)
    if not (PG_BIN / "pg_ctl.exe").exists():
        if not ZIP_PATH.exists():
            print(f"Downloading portable PostgreSQL 16 binaries from {PG_URL} ...")
            urllib.request.urlretrieve(PG_URL, ZIP_PATH)
            print(f"Downloaded {ZIP_PATH.stat().st_size // (1024 * 1024)} MB")
        print("Extracting PostgreSQL 16 binaries ...")
        with zipfile.ZipFile(ZIP_PATH) as z:
            z.extractall(BIN_ROOT)
        ZIP_PATH.unlink(missing_ok=True)

    if not (PG_DATA / "PG_VERSION").exists():
        print("Initializing PostgreSQL 16 data directory (.pgdata) ...")
        subprocess.run(
            [
                str(PG_BIN / "initdb.exe"),
                "-D",
                str(PG_DATA),
                "-U",
                "timelab",
                "-A",
                "trust",
                "--encoding=UTF8",
                "--locale=C",
            ],
            check=True,
        )

    log_file = BIN_ROOT / "postgres.log"
    print("Starting PostgreSQL 16 on 127.0.0.1:5432 ...")
    subprocess.run(
        [
            str(PG_BIN / "pg_ctl.exe"),
            "-D",
            str(PG_DATA),
            "-l",
            str(log_file),
            "-o",
            "-p 5432 -h 127.0.0.1",
            "-w",
            "start",
        ],
        check=True,
    )

    for db_name in ("timelab", "timelab_test"):
        res = subprocess.run(
            [
                str(PG_BIN / "psql.exe"),
                "-h",
                "127.0.0.1",
                "-p",
                "5432",
                "-U",
                "timelab",
                "-d",
                "postgres",
                "-tAc",
                f"SELECT 1 FROM pg_database WHERE datname='{db_name}'",
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        if res.stdout.strip() != "1":
            subprocess.run(
                [
                    str(PG_BIN / "createdb.exe"),
                    "-h",
                    "127.0.0.1",
                    "-p",
                    "5432",
                    "-U",
                    "timelab",
                    db_name,
                ],
                check=True,
            )
            print(f"Created database: {db_name}")

    print("PostgreSQL 16 ready on postgresql://timelab:timelab_dev_password@127.0.0.1:5432/timelab")


if __name__ == "__main__":
    main()
