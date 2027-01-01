"use client";

interface ProductTypeSelectorProps {
  isService: boolean;
  onSelectType: (isService: boolean) => void;
}

export function ProductTypeSelector({
  isService,
  onSelectType,
}: ProductTypeSelectorProps) {
  return (
    <fieldset className="grid grid-cols-2 gap-2 border-0 p-0">
      <legend className="mb-1.5 text-xs font-bold text-slate-700">Stok</legend>
      {[
        { value: true, label: "Dibuat saat dipesan" },
        { value: false, label: "Stok dihitung" },
      ].map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={isService === option.value}
          onClick={() => onSelectType(option.value)}
          className={`h-11 rounded-full border text-xs font-bold ${
            isService === option.value
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}
