export function CategoryIcon({
  type,
}: {
  type: "house" | "sofa" | "hammer";
}) {
  if (type === "house") {
    return (
      <svg viewBox="0 0 24 24">
        <path d="M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5M9 21v-7h6v7" />
      </svg>
    );
  }

  if (type === "sofa") {
    return (
      <svg viewBox="0 0 24 24">
        <path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M4 11a2 2 0 0 0-2 2v4h20v-4a2 2 0 0 0-2-2M4 17v3m16-3v3M4 13h16" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24">
      <path d="m14.5 5.5 4-4 4 4-4 4-4-4Z" />
      <path d="m12.8 7.2 4 4L7.2 20.8a2.1 2.1 0 0 1-3-3L12.8 7.2Z" />
      <path d="m11.5 8.5 4 4" />
    </svg>
  );
}

export function EditIcon() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15z" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
    </svg>
  );
}
export function ChargeIcon({ categoryId }: { categoryId: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg viewBox="0 0 24 24" width="19" height="19" {...common}>
      {categoryId === "financieres" && (
        <>
          <path d="M3 9h18L12 3 3 9Z" />
          <path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 19h18M2 22h20" />
        </>
      )}

      {categoryId === "impots" && (
        <>
          <path d="M4 21h16M6 21V8h12v13M4 8h16L12 3 4 8Z" />
          <path d="M9 12h6M9 16h6" />
        </>
      )}

      {categoryId === "assurances" && (
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z M9 12l2 2 4-4" />
      )}

      {categoryId === "copropriete" && (
        <>
          <rect x="4" y="3" width="16" height="18" rx="1" />
          <path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3" />
        </>
      )}

      {categoryId === "gestion" && (
        <>
          <rect x="3" y="7" width="18" height="14" rx="2" />
          <path d="M9 7V4h6v3M3 12h18M10 12v2h4v-2" />
        </>
      )}

      {categoryId === "fonctionnement" && (
        <>
          <path d="m14 6 4-4 4 4-4 4M13 7 4 16l4 4 9-9" />
          <path d="m3 21 3-3" />
        </>
      )}

      {categoryId === "deplacement" && (
        <>
          <path d="M3 14l2-6h14l2 6v5H3v-5Z" />
          <path d="M5 14h14M7 19v2M17 19v2M7 11h10" />
          <circle cx="7" cy="16" r="1" />
          <circle cx="17" cy="16" r="1" />
        </>
      )}

      {categoryId === "non-deductibles" && (
        <>
          <path d="M6 2h9l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path d="M14 2v6h6M8 12h8M8 16h8" />
        </>
      )}

      {categoryId === "autres" && (
        <>
          <path d="M6 3h12l3 3v15H3V6l3-3Z" />
          <path d="M7 10h10M7 14h10M7 18h6" />
          <path d="M15 3v4h4" />
        </>
      )}
    </svg>
  );
}
