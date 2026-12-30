import importlib
import pkgutil
from pathlib import Path

def load_events():
    package_path = Path(__file__).parent

    for module in pkgutil.iter_modules([str(package_path)]):
        if module.name in {"event_dispatcher", "loader"}:
            continue

        importlib.import_module(f"{__package__}.{module.name}")