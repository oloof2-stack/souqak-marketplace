import postgres from 'postgres';

describe('Database diagnostic', () => {
  it('connects directly to local PostgreSQL', async () => {
    const url = process.env.DATABASE_URL;

    if (!url) {
      throw new Error('DATABASE_URL missing');
    }

    const parsed = new URL(url);

    if (!['127.0.0.1', 'localhost'].includes(parsed.hostname) ||
        parsed.port !== '54322') {
      throw new Error('SECURITY: Non-local database blocked');
    }

    console.log('Database host:', parsed.hostname);
    console.log('Database port:', parsed.port);

    const sql = postgres(url, {
      ssl: false,
      connect_timeout: 10,
      max: 1,
    });

    try {
      const result = await sql`SELECT 1 AS ok`;
      console.log('Database result:', result);
      expect(result[0].ok).toBe(1);
    } finally {
      await sql.end({ timeout: 5 });
    }
  });
});
