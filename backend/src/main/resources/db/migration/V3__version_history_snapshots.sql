ALTER TABLE document_snapshots DROP CONSTRAINT IF EXISTS document_snapshots_room_id_key;
ALTER TABLE document_snapshots ADD COLUMN IF NOT EXISTS created_by VARCHAR(50);
ALTER TABLE document_snapshots ADD COLUMN IF NOT EXISTS label VARCHAR(100);
ALTER TABLE document_snapshots ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW();

UPDATE document_snapshots SET created_at = COALESCE(updated_at, NOW()) WHERE created_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_document_snapshots_room_created
    ON document_snapshots(room_id, created_at DESC, id DESC);

