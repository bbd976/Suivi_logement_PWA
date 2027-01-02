import type { Amortissement } from "../types";

export const getAnnualAmount = (item: Amortissement) =>
  item.amount / item.duration;

export const getValidatedTotal = (item: Amortissement) =>
  Object.values(item.deductions || {}).reduce(
    (total, value) => total + Math.max(0, Number(value) || 0),
    0
  );

export function getProposal(item: Amortissement, year: number) {
  if (
    year < item.startYear ||
    year >= item.startYear + item.duration
  ) {
    return 0;
  }

  const annual = getAnnualAmount(item);
  const alreadyDeducted = getValidatedTotal(item);
  const alreadyThisYear = Number(item.deductions?.[String(year)] || 0);
  const deductedBefore = alreadyDeducted - alreadyThisYear;

  return Math.min(
    annual,
    Math.max(0, item.amount - deductedBefore)
  );
}

export const getFullHistory = (item: Amortissement) =>
  Array.from(
    { length: item.duration },
    (_, index) => item.startYear + index
  );

export const getCumulativeDeduction = (
  item: Amortissement,
  year: number
) =>
  Math.min(
    item.amount,
    Object.entries(item.deductions || {})
      .filter(([deductionYear]) => Number(deductionYear) <= year)
      .reduce(
        (total, [, value]) =>
          total + Math.max(0, Number(value) || 0),
        0
      )
  );

export const getRemainingAmountAtYear = (
  item: Amortissement,
  year: number
) =>
  Math.max(
    0,
    item.amount - getCumulativeDeduction(item, year)
  );

export const getProgress = (item: Amortissement) =>
  item.amount
    ? Math.min(
        100,
        (getValidatedTotal(item) / item.amount) * 100
      )
    : 0;
