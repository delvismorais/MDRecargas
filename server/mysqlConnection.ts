import type { PoolOptions } from "mysql2/promise";

/**
 * mysql2 does not understand MySQL's `ssl-mode` URL parameter. It parses every
 * URL query parameter as a connection option, warns about `ssl-mode`, and then
 * connects without TLS. Convert the MySQL mode into mysql2's supported `ssl`
 * option before creating the pool.
 */
export function buildMysqlPoolOptions(databaseUrl: string): PoolOptions {
  const uri = new URL(databaseUrl);
  const sslModeParameter = uri.searchParams.has("ssl-mode")
    ? "ssl-mode"
    : uri.searchParams.has("sslMode")
      ? "sslMode"
      : undefined;
  const sslMode = sslModeParameter
    ? uri.searchParams.get(sslModeParameter)?.trim().toUpperCase()
    : undefined;

  if (sslModeParameter) uri.searchParams.delete(sslModeParameter);

  const options: PoolOptions = {
    uri: uri.toString(),
    connectionLimit: 10,
    maxIdle: 10,
    idleTimeout: 60_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  };

  switch (sslMode) {
    case undefined:
    case "DISABLED":
      break;
    case "PREFERRED":
    case "REQUIRED":
      // MySQL's REQUIRED mode encrypts the connection without requiring the
      // server certificate to be verifiable. VERIFY_* modes below retain CA
      // verification. This matches the mode already present in the Render URL.
      options.ssl = { rejectUnauthorized: false };
      break;
    case "VERIFY_CA":
    case "VERIFY_IDENTITY":
      options.ssl = { rejectUnauthorized: true };
      break;
    default:
      throw new Error(`Unsupported MySQL ssl-mode: ${sslMode}`);
  }

  return options;
}
