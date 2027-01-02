import type { Amortissement, Exercise } from "../types";
import { createDefaultCharges } from "./categories";

export const STORAGE_KEY = "sl-amortissements";
export const EXERCISES_KEY = "sl-exercices-amortissements";

export function readItems(): Amortissement[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function readExercises(): Exercise[] {
  try {
    const saved = JSON.parse(
      localStorage.getItem(EXERCISES_KEY) || "[]"
    );

    return saved.map((item: Exercise) => {
  const defaultCharges = createDefaultCharges();
  const savedCopropriete = item.charges?.copropriete;

  const coproprieteIsUpdated =
    Array.isArray(savedCopropriete) &&
    savedCopropriete.length === 2 &&
    savedCopropriete[0]?.label ===
      "Charges de copropriété récupérables" &&
    savedCopropriete[1]?.label ===
      "Charges de copropriété non récupérables";

  return {
    ...item,
    rent: Number(item.rent) || 0,
    recoveredCharges: Number(item.recoveredCharges) || 0,
    otherReceipts: Array.isArray(item.otherReceipts)
      ? item.otherReceipts
      : [{ id: Date.now() + Math.random(), label: "", amount: 0 }],
    charges: {
      ...defaultCharges,
      ...(item.charges && typeof item.charges === "object"
        ? item.charges
        : {}),
      copropriete: coproprieteIsUpdated
        ? savedCopropriete
        : defaultCharges.copropriete,
    },
  };
});
  } catch {
    return [];
  }
}

