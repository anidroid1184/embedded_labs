"""Tables of v0.2

v0.2 created them on start-up, so a database that already has them is left as it is.
"""

import sqlalchemy as sa

from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    if sa.inspect(op.get_bind()).has_table("lessons"):
        return
    timestamp = sa.DateTime(timezone=True)
    op.create_table(
        "lessons",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("slug", sa.Text(), nullable=False, unique=True),
        sa.Column("title", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("summary", sa.JSON(), nullable=False),
        sa.Column("created_at", timestamp, server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", timestamp, server_default=sa.func.now(), nullable=False),
    )
    lesson_id = sa.ForeignKey("lessons.id", ondelete="CASCADE")
    op.create_table(
        "lesson_steps",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("lesson_id", sa.Uuid(), lesson_id, primary_key=True),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("kind", sa.Text(), nullable=False),
        sa.Column("title", sa.JSON(), nullable=False),
        sa.Column("narration", sa.JSON(), nullable=False),
        sa.Column("visual", sa.JSON(), nullable=False),
    )
    op.create_table(
        "progress",
        sa.Column("guest_id", sa.Uuid(), primary_key=True),
        sa.Column(
            "lesson_id",
            sa.Uuid(),
            sa.ForeignKey("lessons.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("step_id", sa.Text(), primary_key=True),
        sa.Column("completed", sa.Boolean(), nullable=False),
        sa.Column("updated_at", timestamp, server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    for table in ("progress", "lesson_steps", "lessons"):
        op.drop_table(table)
