import { describe, expect, it } from "vitest";
import { buildMysqlPoolOptions } from "./mysqlConnection";

describe("buildMysqlPoolOptions", () => {
  it("translates ssl-mode=REQUIRED to mysql2 TLS options and removes the invalid URI option", () => {
    const options = buildMysqlPoolOptions(
      "mysql://user:password@db.example:4000/shop?ssl-mode=REQUIRED&connectTimeout=2500",
    );

    expect(options.ssl).toEqual({ rejectUnauthorized: false });
    expect(options.uri).toBe(
      "mysql://user:password@db.example:4000/shop?connectTimeout=2500",
    );
    expect(options.connectionLimit).toBe(10);
  });

  it("keeps certificate verification enabled for VERIFY_CA and VERIFY_IDENTITY", () => {
    for (const mode of ["VERIFY_CA", "VERIFY_IDENTITY"]) {
      const options = buildMysqlPoolOptions(
        `mysql://user:password@db.example/shop?ssl-mode=${mode}`,
      );
      expect(options.ssl).toEqual({ rejectUnauthorized: true });
    }
  });

  it("does not enable TLS when ssl-mode is absent", () => {
    const options = buildMysqlPoolOptions("mysql://user:password@db.example/shop");
    expect(options.ssl).toBeUndefined();
  });

  it("rejects unrecognized SSL modes instead of silently weakening the connection", () => {
    expect(() =>
      buildMysqlPoolOptions("mysql://user:password@db.example/shop?ssl-mode=UNKNOWN"),
    ).toThrow("Unsupported MySQL ssl-mode: UNKNOWN");
  });
});
