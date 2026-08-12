"""add subject_line to generated_drafts

Revision ID: 73d45c153463
Revises: a0db9b6ad2cb
Create Date: 2026-08-12 00:30:01.119283

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '73d45c153463'
down_revision: Union[str, Sequence[str], None] = 'a0db9b6ad2cb'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema.

    Nullable, no default -- purely additive, zero-downtime. Existing rows
    get NULL (no subject line on record); routes.py/DraftViewer.jsx/
    export_docx.py all already treat a missing subject_line as "render
    nothing", matching the old brief-block's behavior for drafts with no
    brief on record.
    """
    op.add_column("generated_drafts", sa.Column("subject_line", sa.String(length=80), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("generated_drafts", "subject_line")
