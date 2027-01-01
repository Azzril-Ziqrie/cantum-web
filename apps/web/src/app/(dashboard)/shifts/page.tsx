"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DashboardLayout } from "../../../components/layout/dashboard-layout";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { useHasPermission } from "../../../features/auth/hooks/useHasPermission";
import { ShiftReportView } from "../../../features/shift/components/ShiftReportView";
import {
  useCurrentShift,
  useShiftAction,
} from "../../../features/shift/hooks/useShift";
import { shiftApi } from "../../../features/shift/services/shiftApi";
import { formatDate, formatRupiah } from "../../../lib/utils";

const card = "space-y-3 rounded-2xl bg-white p-5 shadow-xs";

export default function ShiftPage() {
  const canSell = useHasPermission("pos:access");
  const current = useCurrentShift();
  const history = useQuery({
    queryKey: ["shift", "list"],
    queryFn: shiftApi.list,
  });
  const [selected, setSelected] = useState<string | null>(null);
  const report = useQuery({
    queryKey: ["shift", "report", selected],
    queryFn: () => shiftApi.report(selected as string),
    enabled: !!selected,
  });

  const [openingCash, setOpeningCash] = useState("");
  const [counted, setCounted] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [type, setType] = useState<"in" | "out">("out");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const open = useShiftAction(shiftApi.open, () => {
    setOpeningCash("");
    setSelected(null);
  });
  const movement = useShiftAction(shiftApi.movement, () => {
    setAmount("");
    setReason("");
  });
  const close = useShiftAction(shiftApi.close, (result) => {
    setCounted("");
    setConfirming(false);
    setSelected(result.id);
  });

  const shift = current.data;

  return (
    <DashboardLayout requiredPermission={["pos:access", "pos:shift_approve"]}>
      <main className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-xl space-y-4">
          <h1 className="text-2xl tracking-tight">Shift & Klerek</h1>

          {canSell && current.isSuccess && !shift && (
            <form
              className={card}
              onSubmit={(e) => {
                e.preventDefault();
                open.mutate(openingCash);
              }}
            >
              <h2 className="text-lg">Buka shift</h2>
              <label className="block text-sm" htmlFor="opening">
                Modal awal di laci (Rp)
              </label>
              <Input
                id="opening"
                type="number"
                inputMode="numeric"
                min={0}
                required
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
              />
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={open.isPending}
              >
                Mulai Shift
              </Button>
            </form>
          )}

          {shift && (
            <>
              <section className={card}>
                <h2 className="text-lg">Shift berjalan</h2>
                <p className="text-sm text-slate-500">
                  Dibuka {formatDate(shift.openedAt)} · modal{" "}
                  {formatRupiah(shift.openingCash)}
                </p>
                {shift.movements.map((m) => (
                  <p key={m.id} className="text-xs text-slate-500">
                    Kas {m.type === "in" ? "masuk" : "keluar"}{" "}
                    {formatRupiah(m.amount)}: {m.reason}
                  </p>
                ))}
              </section>

              <form
                className={card}
                onSubmit={(e) => {
                  e.preventDefault();
                  movement.mutate({ type, amount, reason });
                }}
              >
                <h2 className="text-lg">Kas masuk / keluar</h2>
                <div className="grid grid-cols-2 gap-2">
                  {(["out", "in"] as const).map((value) => (
                    <Button
                      key={value}
                      variant={type === value ? "primary" : "outline"}
                      aria-pressed={type === value}
                      onClick={() => setType(value)}
                    >
                      {value === "out" ? "Keluar" : "Masuk"}
                    </Button>
                  ))}
                </div>
                <Input
                  aria-label="Nominal"
                  placeholder="Nominal (Rp)"
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <Input
                  aria-label="Alasan"
                  placeholder="Alasan, misalnya beli es batu"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="outline"
                  disabled={movement.isPending}
                >
                  Catat
                </Button>
              </form>

              <form
                className={card}
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfirming(true);
                }}
              >
                <h2 className="text-lg">Klerek (tutup shift)</h2>
                <p className="text-xs text-slate-500">
                  Hitung semua uang di laci, termasuk modal awal. Angka sistem
                  baru tampil setelah dikirim dan tidak bisa diubah.
                </p>
                <Input
                  aria-label="Uang yang dihitung"
                  placeholder="Uang yang dihitung (Rp)"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  required
                  value={counted}
                  onChange={(e) => {
                    setCounted(e.target.value);
                    setConfirming(false);
                  }}
                />
                {confirming ? (
                  <Button
                    size="lg"
                    className="w-full"
                    disabled={close.isPending}
                    onClick={() => close.mutate(counted)}
                  >
                    Ya, tutup dengan {formatRupiah(Number(counted))}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="lg"
                    variant="outline"
                    className="w-full"
                  >
                    Tutup Shift
                  </Button>
                )}
              </form>
            </>
          )}

          {report.data && (
            <ShiftReportView key={report.data.id} report={report.data} />
          )}
          {report.isError && (
            <p className="text-sm text-rose-700">{report.error.message}</p>
          )}

          <section className={card}>
            <h2 className="text-lg">Riwayat shift</h2>
            {history.data?.length === 0 && (
              <p className="text-sm text-slate-500">Belum ada shift.</p>
            )}
            {history.data?.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelected(s.id)}
                className="flex min-h-11 w-full items-center justify-between gap-2 border-t border-slate-100 py-2 text-left text-xs"
              >
                <span>
                  {s.userName} · {formatDate(s.openedAt)}
                </span>
                <span
                  className={s.difference ? "text-rose-700" : "text-slate-500"}
                >
                  {s.status === "open"
                    ? "Buka"
                    : s.difference
                      ? `Selisih ${formatRupiah(s.difference)}`
                      : "Pas"}
                </span>
              </button>
            ))}
          </section>
        </div>
      </main>
    </DashboardLayout>
  );
}
