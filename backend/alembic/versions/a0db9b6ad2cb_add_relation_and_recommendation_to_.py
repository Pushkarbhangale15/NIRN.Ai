"""add relation and recommendation to draft_conflicts

Revision ID: a0db9b6ad2cb
Revises: afd8d23e266f
Create Date: 2026-08-11 20:15:01.828403

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a0db9b6ad2cb'
down_revision: Union[str, Sequence[str], None] = 'afd8d23e266f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema.

    Both columns are nullable with no default -- purely additive, zero-downtime.
    Existing rows get NULL in both (routes.py treats NULL relation as OVERLAP,
    matching the previously-hardcoded behavior exactly for pre-existing data).
    """
    op.add_column("draft_conflicts", sa.Column("relation", sa.String(length=20), nullable=True))
    op.add_column("draft_conflicts", sa.Column("recommendation", sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("draft_conflicts", "recommendation")
    op.drop_column("draft_conflicts", "relation")
