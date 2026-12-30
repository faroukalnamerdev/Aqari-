export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const requiredInAllEnvs = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
  const nodeEnv = String(config.NODE_ENV || 'development');

  if (nodeEnv !== 'test') {
    const missing = requiredInAllEnvs.filter((key) => {
      const value = config[key];
      return typeof value !== 'string' || value.trim().length === 0;
    });

    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
  }

  return config;
}
