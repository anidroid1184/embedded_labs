"""Arcade rounds, and the boss of each unit"""

import sqlalchemy as sa

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # The API fills the boss from content/ when it starts
    op.add_column("units", sa.Column("boss", sa.JSON(), server_default="{}", nullable=False))
    op.create_table(
        "arcade_rounds",
        sa.Column(
            "student_id",
            sa.Uuid(),
            sa.ForeignKey("students.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("played_at", sa.DateTime(timezone=True), primary_key=True),
        sa.Column("game", sa.String(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("arcade_rounds")
    op.drop_column("units", "boss")
