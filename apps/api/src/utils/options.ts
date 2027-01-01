import type { ProductOption } from "@onepay/types";

/** Membaca tambahan/topping (JSON) dan membuang isi yang tidak sah. */
export function parseOptions(raw: unknown): ProductOption[] {
  try {
    const list = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(list)) return [];
    return list
      .map((o) => ({
        name: String(o?.name ?? "").trim(),
        price: Number(o?.price),
      }))
      .filter((o) => o.name && Number.isFinite(o.price) && o.price >= 0);
  } catch {
    return [];
  }
}
