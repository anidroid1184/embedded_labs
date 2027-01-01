"""Stage and links of each unit"""

import sqlalchemy as sa

from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # The API fills both from content/ when it starts
    op.add_column("units", sa.Column("stage", sa.JSON(), server_default="{}", nullable=False))
    op.add_column("units", sa.Column("links", sa.JSON(), server_default="[]", nullable=False))


def downgrade() -> None:
    op.drop_column("units", "links")
    op.drop_column("units", "stage")
