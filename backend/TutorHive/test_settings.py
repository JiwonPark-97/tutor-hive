import sys

import pytest
from .settings import *  # Import everything from base settings

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

DEBUG = False

if not any(arg.startswith("test") or "pytest" in arg for arg in sys.argv):
    raise RuntimeError("Tests should not run on production database!")
