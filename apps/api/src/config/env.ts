const NODE_ENV = process.env.NODE_ENV || "development";

/** Di production, rahasia wajib diisi lewat environment; tidak ada nilai cadangan. */
function secret(name: string, devValue: string): string {
  const value = process.env[name];
  if (value) return value;
  if (NODE_ENV === "production") {
    throw new Error(`Environment ${name} wajib diisi di production.`);
  }
  return devValue;
}

export const env = {
  PORT: process.env.PORT || 4000,
  NODE_ENV,
  JWT_SECRET: secret("JWT_SECRET", "onepay_dev_only_jwt_secret"),
  PAYMENT_GATEWAY_SERVER_KEY: secret(
    "PAYMENT_GATEWAY_SERVER_KEY",
    "SB-Mid-server-dev-only",
  ),
  // Simulasi pelunasan tanpa gateway. Tidak pernah aktif di production.
  ALLOW_MOCK_PAYMENT:
    NODE_ENV !== "production" && process.env.ALLOW_MOCK_PAYMENT === "true",
};
