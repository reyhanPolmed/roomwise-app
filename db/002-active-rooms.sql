-- Retain historical references while retiring the original example inventory.
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;

