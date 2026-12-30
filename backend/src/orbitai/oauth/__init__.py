"""OAuth module: Authlib-backed Google + GitHub sign-in.

Imported lazily by the app factory only when ``FEATURE_OAUTH`` is true so
the ``authlib`` extra stays optional.
"""

from orbitai.oauth.client import build_oauth
from orbitai.oauth.router import router

__all__ = ("build_oauth", "router")
