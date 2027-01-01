"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { parseApiErrorMessage } from "../../../lib/form-helpers";
import { shiftApi } from "../services/shiftApi";

export function useCurrentShift() {
  return useQuery({
    queryKey: ["shift", "current"],
    queryFn: shiftApi.current,
  });
}

/** Mutasi shift: segarkan semua data shift dan tampilkan pesan gagal dari server. */
export function useShiftAction<A, R>(
  run: (arg: A) => Promise<R>,
  onDone?: (result: R) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["shift"] });
      onDone?.(result);
    },
    onError: (err: unknown) => {
      toast.error(parseApiErrorMessage(err, "Gagal memproses shift."));
    },
  });
}
