-- Existing databases without remaining_capacity only. Fresh schema already includes it.
ALTER TABLE experience_slots ADD COLUMN remaining_capacity INTEGER GENERATED ALWAYS AS (capacity - booked_count) VIRTUAL CHECK (remaining_capacity >= 0);
