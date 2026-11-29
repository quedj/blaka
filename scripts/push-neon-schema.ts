import 'dotenv/config';
import { isNeonConfigured, pushNeonSchema } from '../server/neonDb';

async function main() {
  if (!isNeonConfigured()) {
    console.error('[db:push] DATABASE_URL is not configured or invalid.');
    process.exit(1);
  }
  const res = await pushNeonSchema({ force: true });
  if (!res.ok) {
    console.error('[db:push] Failed:', res.error);
    process.exit(1);
  }
  console.log(`[db:push] Done! Applied ${res.statementsApplied} statements to Neon PostgreSQL.`);
}

main().catch((err) => {
  console.error('[db:push] Unexpected error:', err);
  process.exit(1);
});
