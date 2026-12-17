export function assertLocalEnvironment(env: NodeJS.ProcessEnv = process.env): void {
  const check = (value: string | undefined, protocol: string, port: string) => {
    const url = new URL(value ?? '');
    if (url.protocol !== protocol || !['localhost', '127.0.0.1'].includes(url.hostname) || url.port !== port || url.search || url.hash || (protocol === 'http:' && (url.username || url.password || url.pathname !== '/')) || (protocol === 'postgresql:' && url.pathname !== '/postgres')) {
      throw new Error('SECURITY: non-local test endpoint');
    }
  };
  if (env.NODE_ENV !== 'test') throw new Error('SECURITY: test mode required');
  if (env.PORT !== '3002' || env.CORS_ORIGIN !== 'http://localhost:3003') throw new Error('SECURITY: invalid test ports');
  check(env.DATABASE_URL, 'postgresql:', '54322');
  check(env.SUPABASE_URL, 'http:', '54321');
  check(env.PASSWORD_RESET_URL, 'http:', '3003');
  if (!env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('SECURITY: missing local keys');
}
