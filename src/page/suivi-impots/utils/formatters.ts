export function euro(value: number) {
  return (Number(value) || 0).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function numberValue(value: string) {
  return Math.max(0, Number(value.replace(",", ".")) || 0);
}

