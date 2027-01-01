"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Product } from "@onepay/types";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { type ProductFormData, productSchema } from "../schemas/product.schema";
import { useProductMutations } from "./useProductMutations";

export function useProductForm(
  productToEdit?: Product | null,
  onSuccessCallback?: () => void,
  onCloseModal?: (open: boolean) => void,
) {
  const isEditing = !!productToEdit;
  const { createMutation, updateMutation } = useProductMutations();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      price: 0,
      stock: 10,
      isService: true,
      category: "Makanan",
      optionsText: "",
    },
  });

  const { watch, reset, setValue, register, formState } = form;
  const isService = watch("isService");

  useEffect(() => {
    if (productToEdit) {
      reset({
        name: productToEdit.name,
        price: Number(productToEdit.price),
        stock: productToEdit.stock,
        isService: productToEdit.isService,
        category: productToEdit.category,
        optionsText: (productToEdit.options ?? [])
          .map((o) => `${o.name}: ${o.price}`)
          .join("\n"),
      });
    } else {
      reset({
        name: "",
        price: 0,
        stock: 10,
        isService: true,
        category: "Makanan",
        optionsText: "",
      });
    }
  }, [productToEdit, reset]);

  const onSubmit = form.handleSubmit((data) => {
    const payload = {
      name: data.name.trim(),
      price: data.price,
      stock: data.isService ? 0 : data.stock,
      isService: data.isService,
      category: data.category.trim(),
      options: data.optionsText
        .split("\n")
        .map((line) => {
          const [name, price] = line.split(":");
          return { name: name.trim(), price: Number(price?.trim() || 0) };
        })
        .filter((o) => o.name),
    };

    if (isEditing && productToEdit) {
      updateMutation.mutate(
        { id: productToEdit.id, data: payload },
        {
          onSuccess: () => {
            if (onCloseModal) onCloseModal(false);
            if (onSuccessCallback) onSuccessCallback();
          },
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          if (onCloseModal) onCloseModal(false);
          if (onSuccessCallback) onSuccessCallback();
        },
      });
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  return {
    form,
    onSubmit,
    isEditing,
    isService,
    isPending,
    setValue,
    register,
    errors: formState.errors,
  };
}
