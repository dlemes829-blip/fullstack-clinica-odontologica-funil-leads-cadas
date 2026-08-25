import pg from 'pg';
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
const gunzip = promisify(zlib.gunzip);

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL não configurada');

export const pool = new Pool({
  connectionString,
  ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

export async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS actions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        action_date DATE NOT NULL,
        location TEXT,
        campaign TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS leads (
        id BIGSERIAL PRIMARY KEY,
        source_key TEXT UNIQUE,
        action_id TEXT NOT NULL REFERENCES actions(id) ON DELETE CASCADE,
        sheet_number INTEGER,
        name TEXT NOT NULL,
        phone_raw TEXT,
        phone_normalized TEXT,
        captured_by TEXT,
        appointment_note TEXT,
        status TEXT NOT NULL DEFAULT 'Novo',
        status_raw TEXT,
        scheduled_by TEXT,
        outcome TEXT,
        outcome_date DATE,
        value NUMERIC(12,2),
        extra_raw TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS conversions (
        id BIGSERIAL PRIMARY KEY,
        source_key TEXT UNIQUE,
        name TEXT NOT NULL,
        effective_date DATE,
        value NUMERIC(12,2),
        tool TEXT,
        scheduled_by TEXT,
        converted_by TEXT,
        bonus NUMERIC(12,2),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id BIGSERIAL PRIMARY KEY,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        event TEXT NOT NULL,
        actor_name TEXT NOT NULL,
        before_data JSONB,
        after_data JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_leads_action_id ON leads(action_id);
      CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
      CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone_normalized);
      CREATE INDEX IF NOT EXISTS idx_leads_updated_at ON leads(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id, created_at DESC);
    `);

    const compressed = await fs.readFile(new URL('./seed-data.json.gz', import.meta.url));
    const raw = await gunzip(compressed);
    const seed = JSON.parse(raw.toString('utf8'));

    for (const action of seed.actions) {
      await client.query(
        `INSERT INTO actions(id,name,action_date,location,campaign)
         VALUES($1,$2,$3,$4,$5)
         ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name, action_date=EXCLUDED.action_date, location=EXCLUDED.location, campaign=EXCLUDED.campaign`,
        [action.id, action.name, action.date, action.location, action.campaign]
      );
    }

    for (const lead of seed.leads) {
      await client.query(
        `INSERT INTO leads(source_key,action_id,sheet_number,name,phone_raw,phone_normalized,captured_by,appointment_note,status,status_raw,scheduled_by,outcome,outcome_date,value,extra_raw)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT(source_key) DO NOTHING`,
        [`xlsx-row-${lead.source_row}`, lead.action_id, lead.sheet_number, lead.name, lead.phone_raw, lead.phone_normalized, lead.captured_by, lead.appointment_note, lead.status, lead.status_raw, lead.scheduled_by, lead.outcome, lead.outcome_date, lead.value, lead.extra_raw]
      );
    }

    for (const conversion of seed.conversions) {
      await client.query(
        `INSERT INTO conversions(source_key,name,effective_date,value,tool,scheduled_by,converted_by,bonus)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT(source_key) DO NOTHING`,
        [`xlsx-conversion-row-${conversion.source_row}`, conversion.name, conversion.date, conversion.value, conversion.tool, conversion.scheduled_by, conversion.converted_by, conversion.bonus]
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export function digitsOnly(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return null;
  return digits.length > 11 ? digits.slice(-11) : digits;
}
