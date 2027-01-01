"use client";

import type { ShiftReport } from "@onepay/types";
import { Printer } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { formatDate, formatRupiah } from "../../../lib/utils";
import { useHasPermission } from "../../auth/hooks/useHasPermission";
import { useShiftAction } from "../hooks/useShift";
import { shiftApi } from "../services/shiftApi";

function differenceText(difference: number) {
  if (difference === 0) return "Pas";
  return difference > 0
    ? `Lebih ${formatRupiah(difference)}`
    : `Kurang ${formatRupiah(-difference)}`;
}

export function ShiftReportView({ report }: { report: ShiftReport }) {
  const canApprove = useHasPermission("pos:shift_approve");
  const [note, setNote] = useState("");
  const saveNote = useShiftAction((text: string) =>
    shiftApi.note(report.id, text),
  );
  const approve = useShiftAction(() => shiftApi.approve(report.id));

  const s = report.summary;
  const difference = report.difference ?? 0;
  const closed = report.status === "closed";
  const rows: [string, string][] = [
    ["Kasir", report.userName ?? "-"],
    ["Buka", formatDate(report.openedAt)],
    ["Tutup", report.closedAt ? formatDate(report.closedAt) : "Masih buka"],
    ["Transaksi", String(s.transactionCount)],
    ["Total penjualan", formatRupiah(s.totalSales)],
    ["QRIS", formatRupiah(s.byMethod.qris ?? 0)],
    ["Transfer", formatRupiah(s.byMethod.transfer ?? 0)],
    ["Pajak", formatRupiah(s.taxAmount)],
    ["Service", formatRupiah(s.serviceAmount)],
    ["Modal awal", formatRupiah(report.openingCash)],
    ["Penjualan tunai", formatRupiah(s.byMethod.cash ?? 0)],
    ["Kas masuk", formatRupiah(s.cashIn)],
    ["Kas keluar", formatRupiah(s.cashOut)],
  ];
  if (closed) {
    rows.push(
      ["Uang seharusnya", formatRupiah(report.expectedCash ?? 0)],
      ["Uang dihitung", formatRupiah(report.countedCash ?? 0)],
      ["Selisih", differenceText(difference)],
    );
  }
  if (report.closingNote) rows.push(["Alasan", report.closingNote]);
  if (report.approvedByName) {
    rows.push(["Disetujui", report.approvedByName]);
  }

  const table = rows.map(([label, value]) => (
    <div
      key={label}
      style={{ display: "flex", justifyContent: "space-between", gap: 8 }}
    >
      <span>{label}</span>
      <span style={{ textAlign: "right" }}>{value}</span>
    </div>
  ));

  return (
    <section className="space-y-3 rounded-2xl bg-white p-5 text-sm shadow-xs">
      <h2 className="text-lg">Laporan shift</h2>
      {closed && (
        <p
          className={`rounded-xl p-3 text-lg ${difference === 0 ? "bg-emerald-50" : "bg-rose-50 text-rose-700"}`}
        >
          {differenceText(difference)}
        </p>
      )}
      <div className="space-y-1">{table}</div>
      {report.movements.map((m) => (
        <p key={m.id} className="text-xs text-slate-500">
          Kas {m.type === "in" ? "masuk" : "keluar"} {formatRupiah(m.amount)}:{" "}
          {m.reason}
        </p>
      ))}

      {closed && difference !== 0 && !report.approvedAt && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              aria-label="Alasan selisih"
              placeholder="Alasan selisih (diisi kasir)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button
              variant="outline"
              disabled={!note.trim() || saveNote.isPending}
              onClick={() => saveNote.mutate(note)}
            >
              Simpan
            </Button>
          </div>
          {canApprove && report.closingNote && (
            <Button
              className="w-full"
              disabled={approve.isPending}
              onClick={() => approve.mutate(undefined)}
            >
              Setujui Selisih
            </Button>
          )}
        </div>
      )}

      <Button variant="outline" onClick={() => window.print()}>
        <Printer className="h-4 w-4" />
        Cetak Laporan
      </Button>
      {createPortal(
        <div id="thermal-receipt-print">
          <div style={{ textAlign: "center" }}>LAPORAN SHIFT</div>
          {table}
          <div style={{ marginTop: 16 }}>Kasir: ____________</div>
          <div style={{ marginTop: 16 }}>Penerima: _________</div>
        </div>,
        document.body,
      )}
    </section>
  );
}
