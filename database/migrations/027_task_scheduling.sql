BEGIN;
SET LOCAL search_path=solarwise,public;
-- Add planning data to existing tasks; do not manufacture start dates for legacy tasks.
ALTER TABLE tasks ADD COLUMN planned_start_date date,
 ADD COLUMN schedule_milestone boolean NOT NULL DEFAULT false,
 ADD COLUMN schedule_note text NOT NULL DEFAULT '',
 ADD CONSTRAINT ck_tasks_schedule_dates CHECK(planned_start_date IS NULL OR due_date IS NULL OR planned_start_date<=due_date),
 ADD CONSTRAINT ck_tasks_schedule_milestone CHECK(NOT schedule_milestone OR planned_start_date IS NULL OR due_date IS NULL OR planned_start_date=due_date),
 ADD CONSTRAINT ck_tasks_schedule_note CHECK(char_length(schedule_note)<=2000);
ALTER TABLE site_tasks ADD COLUMN planned_start_date date,
 ADD COLUMN schedule_milestone boolean NOT NULL DEFAULT false,
 ADD COLUMN schedule_note text NOT NULL DEFAULT '',
 ADD CONSTRAINT ck_site_tasks_schedule_dates CHECK(planned_start_date IS NULL OR due_date IS NULL OR planned_start_date<=due_date),
 ADD CONSTRAINT ck_site_tasks_schedule_milestone CHECK(NOT schedule_milestone OR planned_start_date IS NULL OR due_date IS NULL OR planned_start_date=due_date),
 ADD CONSTRAINT ck_site_tasks_schedule_note CHECK(char_length(schedule_note)<=2000);
INSERT INTO schema_migrations(version) VALUES ('027_task_scheduling');
COMMIT;
