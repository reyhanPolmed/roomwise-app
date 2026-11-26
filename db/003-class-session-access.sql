-- Keep booking/allocation sessions distinct; optionally let a class use both.
ALTER TABLE classes ADD COLUMN IF NOT EXISTS both_shifts boolean NOT NULL DEFAULT false;
