import type { Shift, ShiftReport } from "@onepay/types";
import { fetchApi } from "../../../lib/api-client";

const post = <T>(path: string, body: unknown = {}) =>
  fetchApi<T>(`/api/v1/shifts${path}`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const shiftApi = {
  current: () => fetchApi<Shift | null>("/api/v1/shifts/current"),
  list: () => fetchApi<Shift[]>("/api/v1/shifts"),
  report: (id: string) => fetchApi<ShiftReport>(`/api/v1/shifts/${id}`),
  open: (openingCash: string) => post<Shift>("/open", { openingCash }),
  movement: (body: { type: "in" | "out"; amount: string; reason: string }) =>
    post("/movements", body),
  close: (countedCash: string) => post<ShiftReport>("/close", { countedCash }),
  note: (id: string, note: string) => post(`/${id}/note`, { note }),
  approve: (id: string) => post<ShiftReport>(`/${id}/approve`),
};
