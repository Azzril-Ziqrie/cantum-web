import { db } from "@onepay/db";
import { parseOptions } from "../../utils/options";
import {
  type PaginationQuery,
  createPaginationMeta,
  parsePaginationParams,
} from "../../utils/pagination";

export interface ProductFilterQuery extends PaginationQuery {
  isService?: string | boolean;
  lowStock?: string | boolean;
  minPrice?: string | number;
  maxPrice?: string | number;
}

export interface CreateProductInput {
  name: string;
  price: number;
  stock: number;
  isService?: boolean;
  category?: string;
  options?: unknown;
}

/** Hanya kolom yang boleh diubah klien; tenantId dan id tidak pernah diambil dari body. */
function productData(data: Partial<CreateProductInput>) {
  if (data.price !== undefined && !(Number(data.price) >= 0)) {
    throw new Error("Harga tidak boleh negatif.");
  }
  if (
    data.stock !== undefined &&
    !(Number.isInteger(data.stock) && data.stock >= 0)
  ) {
    throw new Error("Stok harus bilangan bulat dan tidak negatif.");
  }
  return {
    name: data.name?.trim(),
    price: data.price,
    stock: data.stock,
    isService: data.isService,
    category: data.category?.trim() || undefined,
    options:
      data.options === undefined
        ? undefined
        : JSON.stringify(parseOptions(data.options)),
  };
}

export class ProductService {
  static async getProducts(tenantId: string, query: ProductFilterQuery = {}) {
    const { page, limit, skip, search, sortBy, sortOrder } =
      parsePaginationParams(query);
    const { isService, lowStock, minPrice, maxPrice } = query;

    const isServiceBool =
      typeof isService === "boolean"
        ? isService
        : isService === "true"
          ? true
          : isService === "false"
            ? false
            : undefined;

    const isLowStockBool = lowStock === "true" || lowStock === true;

    const priceFilter =
      minPrice || maxPrice
        ? {
            price: {
              ...(minPrice ? { gte: Number(minPrice) } : {}),
              ...(maxPrice ? { lte: Number(maxPrice) } : {}),
            },
          }
        : {};

    const whereClause = {
      tenantId,
      ...(isServiceBool !== undefined ? { isService: isServiceBool } : {}),
      ...(isLowStockBool ? { isService: false, stock: { lte: 5 } } : {}),
      ...priceFilter,
      ...(search
        ? {
            name: {
              contains: search,
              mode: "insensitive" as const,
            },
          }
        : {}),
    };

    const validSortFields = ["name", "price", "stock", "createdAt"];
    const actualSortBy = validSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";

    const [products, totalItems] = await Promise.all([
      db.product.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
      }),
      db.product.count({ where: whereClause }),
    ]);

    const meta = createPaginationMeta(page, limit, totalItems);
    const formattedProducts = products.map((p) => ({
      ...p,
      price: Number(p.price),
      options: parseOptions(p.options),
    }));

    return { data: formattedProducts, meta };
  }

  static async createProduct(tenantId: string, data: CreateProductInput) {
    const clean = productData(data);
    if (!clean.name || clean.price === undefined) {
      throw new Error("Nama dan harga produk wajib diisi.");
    }
    const product = await db.product.create({
      data: {
        ...clean,
        tenantId,
        name: clean.name,
        price: clean.price,
        stock: data.isService ? 0 : (data.stock ?? 0),
        isService: data.isService ?? false,
      },
    });
    return {
      ...product,
      price: Number(product.price),
      options: parseOptions(product.options),
    };
  }

  static async updateProduct(
    tenantId: string,
    id: string,
    data: Partial<CreateProductInput>,
  ) {
    const product = await db.product.update({
      where: { id, tenantId },
      data: productData(data),
    });
    return {
      ...product,
      price: Number(product.price),
      options: parseOptions(product.options),
    };
  }

  static async deleteProduct(tenantId: string, id: string) {
    await db.product.delete({
      where: { id, tenantId },
    });
    return { id };
  }
}
