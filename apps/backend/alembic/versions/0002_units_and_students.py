"""Units, students and progress per student

Every guest of v0.2 becomes a student and keeps their completed steps.
"""

import sqlalchemy as sa

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    timestamp = sa.DateTime(timezone=True)
    op.create_table(
        "units",
        sa.Column("slug", sa.String(), primary_key=True),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("title", sa.JSON(), nullable=False),
        sa.Column("summary", sa.JSON(), nullable=False),
    )
    with op.batch_alter_table("lessons") as lessons:
        lessons.add_column(sa.Column("unit_slug", sa.String()))
        lessons.add_column(sa.Column("position", sa.Integer(), server_default="0", nullable=False))
        lessons.add_column(sa.Column("kind", sa.String(), server_default="lesson", nullable=False))
        lessons.add_column(sa.Column("minutes", sa.Integer(), server_default="5", nullable=False))
        lessons.alter_column("slug", type_=sa.String(), existing_nullable=False)
        lessons.drop_column("created_at")
        lessons.drop_column("updated_at")
        lessons.create_foreign_key("fk_lessons_unit", "units", ["unit_slug"], ["slug"])

    # The API fills the steps again from content/ when it starts
    op.drop_table("lesson_steps")
    op.create_table(
        "lesson_steps",
        sa.Column(
            "lesson_id",
            sa.Uuid(),
            sa.ForeignKey("lessons.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("content", sa.JSON(), nullable=False),
    )

    op.create_table(
        "students",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("display_name", sa.String(), server_default="", nullable=False),
        sa.Column("avatar", sa.String(), server_default="green", nullable=False),
        sa.Column("locale", sa.String(), server_default="en", nullable=False),
        sa.Column("created_at", timestamp, server_default=sa.func.now(), nullable=False),
    )
    op.create_table(
        "step_progress",
        sa.Column(
            "student_id",
            sa.Uuid(),
            sa.ForeignKey("students.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "lesson_id",
            sa.Uuid(),
            sa.ForeignKey("lessons.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("step_id", sa.String(), primary_key=True),
        sa.Column("completed_at", timestamp, nullable=False),
        sa.Column("attempts", sa.Integer(), server_default="1", nullable=False),
    )
    op.execute(
        "INSERT INTO students (id, created_at) "
        "SELECT guest_id, MIN(updated_at) FROM progress GROUP BY guest_id"
    )
    op.execute(
        "INSERT INTO step_progress (student_id, lesson_id, step_id, completed_at) "
        "SELECT guest_id, lesson_id, step_id, updated_at FROM progress WHERE completed"
    )
    op.drop_table("progress")


def downgrade() -> None:
    raise NotImplementedError("v0.2 cannot store students: restore a backup instead")
