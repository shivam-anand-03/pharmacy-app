import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ChromatogramStore {
  calculationId: string | null;

  setCalculationId: (id: string) => void;
  clearCalculationId: () => void;
}

export const useChromatogramStore = create<ChromatogramStore>()(
  persist(
    (set) => ({
      calculationId: null,

      setCalculationId: (id) =>
        set({
          calculationId: id,
        }),

      clearCalculationId: () =>
        set({
          calculationId: null,
        }),
    }),
    {
      name: "chromatogram-session",
    },
  ),
);
