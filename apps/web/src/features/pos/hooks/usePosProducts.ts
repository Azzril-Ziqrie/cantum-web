"use client";

import type { Product } from "@onepay/types";
import { useQuery } from "@tanstack/react-query";
import { PosApiService } from "../services/posApi";

export function usePosProducts(search = "", filterType = "all") {
  const query = useQuery<Product[]>({
    queryKey: ["products", search, filterType],
    queryFn: () => PosApiService.getProducts(search, filterType),
  });
  const products = query.data ?? [];

  return { ...query, products, totalCount: products.length };
}
