"""SQLAlchemy ORM models.

Every module imports its own models from this package's submodules so
Alembic's autogenerate sees them via ``Base.metadata``.
"""

from orbitai.models.ai import AIMessage, AIThread
from orbitai.models.api_key import APIKey
from orbitai.models.audit_log import AuditLog
from orbitai.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from orbitai.models.invitation import Invitation
from orbitai.models.knowledge import Document, DocumentChunk
from orbitai.models.membership import Membership, Role
from orbitai.models.oauth_account import OAuthAccount
from orbitai.models.organization import Organization
from orbitai.models.subscription import Subscription
from orbitai.models.user import User

__all__ = (
    "AIMessage",
    "AIThread",
    "APIKey",
    "AuditLog",
    "Base",
    "Document",
    "DocumentChunk",
    "Invitation",
    "Membership",
    "OAuthAccount",
    "Organization",
    "Role",
    "Subscription",
    "TimestampMixin",
    "UUIDPrimaryKeyMixin",
    "User",
)
