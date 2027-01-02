
import { useEffect, useMemo, useState } from "react";
import type { Owner, Property, Details, Tenant } from "../types";

type Category =
  | "Immobilier"
  | "Mobilier et équipements"
  | "Travaux et rénovation";

type Amortissement = {
  id: number;
  propertyId: number;
  category: Category;
  name: string;
  amount: number;
  duration: number;
  startYear: number;
  deductions?: Record<string, number>;
};

type OtherReceipt = {
  id: number;
  label: string;
  amount: number;
};

type ChargeLine = {
  id: number;
  label: string;
  amount: number;
  custom?: boolean;
};

type ChargeCategory = {
  id: string;
  title: string;
  icon: string;
  deductible: boolean;
  labels: string[];
};

const chargeCategories: ChargeCategory[] = [
  {
    id: "financieres",
    title: "Charges financières et bancaires",
    icon: "▤",
    deductible: true,
    labels: [
      "Intérêts d'emprunts",
      "Assurance emprunteur",
      "Frais bancaires",
    ],
  },
  {
    id: "impots",
    title: "Impôts et taxes",
    icon: "▣",
    deductible: true,
    labels: ["Taxe foncière", "CFE"],
  },
  {
    id: "assurances",
    title: "Assurances",
    icon: "◇",
    deductible: true,
    labels: [
      "Assurance propriétaire non occupant (PNO)",
      "Assurance multirisque immeuble",
      "Garantie loyers impayés (GLI)",
      "Assurance responsabilité civile propriétaire",
    ],
  },
  {
  id: "copropriete",
  title: "Charges de copropriétés",
  icon: "▦",
  deductible: true,
  labels: [
    "Charges de copropriété récupérables",
    "Charges de copropriété non récupérables",
  ],
},
  {
    id: "gestion",
    title: "Frais de gestion",
    icon: "⚙",
    deductible: true,
    labels: [
      "Expert-comptable",
      "Frais d'agence",
      "Logiciel",
      "Frais de gestion locative",
    ],
  },
  {
    id: "fonctionnement",
    title: "Frais d'entretien et de fonctionnement",
    icon: "🔧",
    deductible: true,
    labels: [
      "Chauffage (chaudières, etc.)",
      "Plomberie",
      "Électricité",
      "Installation",
      "Abonnement",
    ],
  },
  {
    id: "deplacement",
    title: "Frais de déplacement",
    icon: "➤",
    deductible: true,
    labels: [],
  },
  {
    id: "non-deductibles",
    title: "Charges non déductibles",
    icon: "⊘",
    deductible: false,
    labels: [],
  },
  {
    id: "autres",
    title: "Autres",
    icon: "✦",
    deductible: true,
    labels: [],
  },
];

function createDefaultCharges(): Record<string, ChargeLine[]> {
  return Object.fromEntries(
    chargeCategories.map((category) => [
      category.id,
      category.labels.map((label, index) => ({
        id: Date.now() + Math.random() + index,
        label,
        amount: 0,
        custom: false,
      })),
    ])
  );
}

type Exercise = {
  year: number;
  propertyId: number;
  rent?: number;
  recoveredCharges?: number;
  otherReceipts?: OtherReceipt[];
  charges?: Record<string, ChargeLine[]>;
};

type Props = {
  owner: Owner;
  properties: Property[];
  initialProperty: Property | null;
  getDetails: (id: number) => Details;
  tenants: Tenant[];
  onSelectProperty: (property: Property | null) => void;
};

const STORAGE_KEY = "sl-amortissements";
const EXERCISES_KEY = "sl-exercices-amortissements";

const categories: {
  name: Category;
  icon: "house" | "sofa" | "hammer";
}[] = [
  { name: "Immobilier", icon: "house" },
  { name: "Mobilier et équipements", icon: "sofa" },
  { name: "Travaux et rénovation", icon: "hammer" },
];

function CategoryIcon({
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

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
    </svg>
  );
}
function ChargeIcon({ categoryId }: { categoryId: string }) {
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
function readItems(): Amortissement[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function readExercises(): Exercise[] {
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

function euro(value: number) {
  return (Number(value) || 0).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function numberValue(value: string) {
  return Math.max(0, Number(value.replace(",", ".")) || 0);
}

export default function SuiviImpots({
  owner,
  properties,
  initialProperty,
  onSelectProperty,
}: Props) {
  const currentYear = new Date().getFullYear();

  const [activeTab, setActiveTab] = useState<
    "logement" | "exercices"
  >("logement");

  const [selectedPropertyId, setSelectedPropertyId] = useState(
    initialProperty?.id ?? properties[0]?.id ?? 0
  );

  const [items, setItems] = useState<Amortissement[]>(readItems);
  const [exercises, setExercises] = useState<Exercise[]>(readExercises);

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [modalCategory, setModalCategory] =
    useState<Category | null>(null);

  const [editingItemId, setEditingItemId] = useState<number | null>(
    null
  );

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("10");
  const [startYear, setStartYear] = useState(String(currentYear));
  const [error, setError] = useState("");

  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [exerciseYear, setExerciseYear] = useState(
    String(currentYear)
  );

  const [exercisePropertyId, setExercisePropertyId] = useState(
    String(initialProperty?.id ?? properties[0]?.id ?? "")
  );

  const [selectedExercise, setSelectedExercise] =
    useState<Exercise | null>(null);

  const [exerciseStep, setExerciseStep] = useState<
    "recettes" | "charges" | "amortissements"
  >("amortissements");

  const [editingDeductionId, setEditingDeductionId] =
    useState<number | null>(null);

  const [deductionValue, setDeductionValue] = useState("");
  const [showKeypad, setShowKeypad] = useState(false);

  const [expandedChargeCategories, setExpandedChargeCategories] =
    useState<string[]>([]);
    const [showAmortReport, setShowAmortReport] = useState(false);

  const property =
    properties.find((item) => item.id === selectedPropertyId) ||
    initialProperty ||
    properties[0] ||
    ({
      id: 0,
      ownerId: owner.id,
      name: "Logement",
      address: "",
      tenant: "",
    } as Property);

  const exerciseProperty =
    properties.find(
      (item) => item.id === selectedExercise?.propertyId
    ) ||
    initialProperty ||
    properties[0] ||
    property;

  const propertyItems = useMemo(
    () => items.filter((item) => item.propertyId === property.id),
    [items, property.id]
  );

  const exerciseItems = useMemo(
    () =>
      selectedExercise
        ? items.filter(
            (item) => item.propertyId === selectedExercise.propertyId
          )
        : [],
    [items, selectedExercise]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      alert(
        "Le stockage est plein. Impossible d'enregistrer les amortissements."
      );
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(
        EXERCISES_KEY,
        JSON.stringify(exercises)
      );
    } catch {
      alert("Impossible d'enregistrer les exercices.");
    }
  }, [exercises]);

  useEffect(() => {
    if (!selectedExercise && exercises.length > 0) {
      const latest = [...exercises].sort(
        (a, b) => b.year - a.year
      )[0];

      setSelectedExercise(latest);
    }
  }, [exercises, selectedExercise]);

  const updateSelectedExercise = (changes: Partial<Exercise>) => {
    if (!selectedExercise) return;

    const updated = { ...selectedExercise, ...changes };

    setExercises((current) =>
      current.map((item) =>
        item.year === selectedExercise.year &&
        item.propertyId === selectedExercise.propertyId
          ? updated
          : item
      )
    );

    setSelectedExercise(updated);
  };

  const openAddModal = (category: Category) => {
    setModalCategory(category);
    setEditingItemId(null);
    setName("");
    setAmount("");
    setDuration("10");
    setStartYear(String(currentYear));
    setError("");
  };

  const openEditModal = (item: Amortissement) => {
    setModalCategory(item.category);
    setEditingItemId(item.id);
    setName(item.name);
    setAmount(String(item.amount));
    setDuration(String(item.duration));
    setStartYear(String(item.startYear));
    setError("");
  };

  const closeModal = () => {
    setModalCategory(null);
    setEditingItemId(null);
    setError("");
  };

  const saveItem = () => {
    const numericAmount = numberValue(amount);
    const numericDuration = Number(duration);
    const numericYear = Number(startYear);

    if (!name.trim()) {
      return setError("Indique le nom de l'élément.");
    }

    if (!numericAmount || numericAmount <= 0) {
      return setError("Indique un montant HT valide.");
    }

    if (
      !Number.isInteger(numericDuration) ||
      numericDuration <= 0
    ) {
      return setError("Indique une durée valide en années.");
    }

    if (
      !Number.isInteger(numericYear) ||
      numericYear < 1900 ||
      numericYear > currentYear + 1
    ) {
      return setError("Indique une année de début valide.");
    }

    if (editingItemId !== null) {
      setItems((current) =>
        current.map((item) =>
          item.id === editingItemId
            ? {
                ...item,
                name: name.trim(),
                amount: numericAmount,
                duration: numericDuration,
                startYear: numericYear,
              }
            : item
        )
      );
    } else {
      const newItem: Amortissement = {
        id: Date.now(),
        propertyId: property.id,
        category: modalCategory!,
        name: name.trim(),
        amount: numericAmount,
        duration: numericDuration,
        startYear: numericYear,
        deductions: {},
      };

      setItems((current) => [...current, newItem]);
      setExpandedId(newItem.id);
    }

    closeModal();
  };

  const deleteItem = (id: number) => {
    if (
      !window.confirm(
        "Supprimer définitivement cet élément et son historique ?"
      )
    ) {
      return;
    }

    setItems((current) =>
      current.filter((item) => item.id !== id)
    );

    if (expandedId === id) setExpandedId(null);
  };

  const getAnnualAmount = (item: Amortissement) =>
    item.amount / item.duration;

  const getValidatedTotal = (item: Amortissement) =>
    Object.values(item.deductions || {}).reduce(
      (total, value) => total + Math.max(0, Number(value) || 0),
      0
    );

  const getProposal = (item: Amortissement, year: number) => {
    if (
      year < item.startYear ||
      year >= item.startYear + item.duration
    ) {
      return 0;
    }

    const annual = getAnnualAmount(item);
    const alreadyDeducted = getValidatedTotal(item);
    const alreadyThisYear = Number(
      item.deductions?.[String(year)] || 0
    );
    const deductedBefore = alreadyDeducted - alreadyThisYear;

    return Math.min(
      annual,
      Math.max(0, item.amount - deductedBefore)
    );
  };

  const getHistory = (item: Amortissement) => {
    const lastYear = Math.min(
      currentYear,
      item.startYear + item.duration - 1
    );

    return Array.from(
      { length: Math.max(0, lastYear - item.startYear + 1) },
      (_, index) => item.startYear + index
    );
  };
const getFullHistory = (item: Amortissement) =>
  Array.from(
    { length: item.duration },
    (_, index) => item.startYear + index
  );

const getCumulativeDeduction = (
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

const getRemainingAmountAtYear = (
  item: Amortissement,
  year: number
) =>
  Math.max(
    0,
    item.amount - getCumulativeDeduction(item, year)
  );
  const getProgress = (item: Amortissement) =>
    item.amount
      ? Math.min(
          100,
          (getValidatedTotal(item) / item.amount) * 100
        )
      : 0;

  const createExercise = () => {
    const year = Number(exerciseYear);
    const propertyId = Number(exercisePropertyId);

    if (!Number.isInteger(year) || year < 1900 || !propertyId) {
      alert("Choisis une année et un logement valides.");
      return;
    }

    const existing = exercises.find(
      (item) =>
        item.year === year && item.propertyId === propertyId
    );

    const exercise: Exercise = existing || {
      year,
      propertyId,
      rent: 0,
      recoveredCharges: 0,
      otherReceipts: [
        { id: Date.now(), label: "", amount: 0 },
      ],
      charges: createDefaultCharges(),
    };

    if (!existing) {
      setExercises((current) => [...current, exercise]);
    }

    setSelectedExercise(exercise);
    setExerciseStep("recettes");
    setExpandedChargeCategories([]);
    setShowExerciseModal(false);
    setEditingDeductionId(null);
    setShowKeypad(false);
  };

  const deleteExercise = () => {
    if (!selectedExercise) return;

    const confirmed = window.confirm(
      `Supprimer l'exercice ${selectedExercise.year} pour ${exerciseProperty.name} ?\n\nLes recettes, les charges et les amortissements fiscaux retenus pour cette année seront également supprimés.`
    );

    if (!confirmed) return;

    const { year, propertyId } = selectedExercise;

    setExercises((current) =>
      current.filter(
        (item) =>
          !(item.year === year && item.propertyId === propertyId)
      )
    );

    setItems((current) =>
      current.map((item) =>
        item.propertyId === propertyId
          ? {
              ...item,
              deductions: Object.fromEntries(
                Object.entries(item.deductions || {}).filter(
                  ([deductionYear]) =>
                    deductionYear !== String(year)
                )
              ),
            }
          : item
      )
    );

    setSelectedExercise(null);
    setEditingDeductionId(null);
    setShowKeypad(false);
    setExpandedChargeCategories([]);
  };

  const openDeductionEditor = (item: Amortissement) => {
    if (!selectedExercise) return;

    const saved = item.deductions?.[
      String(selectedExercise.year)
    ];

    setEditingDeductionId(item.id);
    setDeductionValue(
      saved === undefined ? "" : String(saved)
    );
    setShowKeypad(true);
  };

  const appendKey = (key: string) => {
    setDeductionValue((current) => {
      if (key === "effacer") return current.slice(0, -1);

      if (key === ",") {
        if (current.includes(",") || current.includes(".")) {
          return current;
        }

        return current + ",";
      }

      return current + key;
    });
  };

  const closeKeypad = () => {
    setShowKeypad(false);
    setEditingDeductionId(null);
    setDeductionValue("");
  };

  const saveDeduction = () => {
    if (!selectedExercise || editingDeductionId === null) {
      return;
    }

    const value = numberValue(deductionValue);
    const item = items.find(
      (entry) => entry.id === editingDeductionId
    );

    if (!item) return;

    const proposal = getProposal(
      item,
      selectedExercise.year
    );

    if (value > item.amount) {
      alert(
        "Le montant retenu ne peut pas dépasser le montant de l'élément."
      );
      return;
    }

    if (
      value > proposal &&
      !window.confirm(
        `Le montant saisi dépasse la proposition de ${euro(proposal)}. Souhaites-tu quand même le conserver ?`
      )
    ) {
      return;
    }

    setItems((current) =>
      current.map((entry) =>
        entry.id === editingDeductionId
          ? {
              ...entry,
              deductions: {
                ...entry.deductions,
                [String(selectedExercise.year)]: value,
              },
            }
          : entry
      )
    );

    closeKeypad();
  };

  

  const totalRetained = selectedExercise
    ? exerciseItems.reduce(
        (total, item) =>
          total +
          (Number(
            item.deductions?.[String(selectedExercise.year)]
          ) || 0),
        0
      )
    : 0;

  const chargeLines = selectedExercise?.charges || {};

  const getChargeCategoryTotal = (categoryId: string) =>
    (chargeLines[categoryId] || []).reduce(
      (total, line) => total + (Number(line.amount) || 0),
      0
    );

  const totalDeductibleCharges = selectedExercise
    ? chargeCategories
        .filter((category) => category.deductible)
        .reduce(
          (total, category) =>
            total + getChargeCategoryTotal(category.id),
          0
        )
    : 0;

  const updateChargeLine = (
    categoryId: string,
    lineId: number,
    changes: Partial<ChargeLine>
  ) => {
    if (!selectedExercise) return;

    const rows =
      selectedExercise.charges || createDefaultCharges();

    updateSelectedExercise({
      charges: {
        ...rows,
        [categoryId]: (rows[categoryId] || []).map((line) =>
          line.id === lineId
            ? { ...line, ...changes }
            : line
        ),
      },
    });
  };

  const addChargeLine = (categoryId: string) => {
    if (!selectedExercise) return;

    const rows =
      selectedExercise.charges || createDefaultCharges();

    updateSelectedExercise({
      charges: {
        ...rows,
        [categoryId]: [
          ...(rows[categoryId] || []),
          {
            id: Date.now() + Math.random(),
            label: "",
            amount: 0,
            custom: true,
          },
        ],
      },
    });

    setExpandedChargeCategories((current) =>
      current.includes(categoryId)
        ? current
        : [...current, categoryId]
    );
  };

  const removeChargeLine = (
    categoryId: string,
    lineId: number
  ) => {
    if (!selectedExercise) return;

    const rows =
      selectedExercise.charges || createDefaultCharges();

    updateSelectedExercise({
      charges: {
        ...rows,
        [categoryId]: (rows[categoryId] || []).filter(
          (line) => line.id !== lineId
        ),
      },
    });
  };

  const toggleChargeCategory = (categoryId: string) => {
    setExpandedChargeCategories((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
    );
  };

  const totalOtherReceipts = (
    selectedExercise?.otherReceipts || []
  ).reduce(
    (total, item) => total + (Number(item.amount) || 0),
    0
  );

  const totalRecipes = selectedExercise
    ? (Number(selectedExercise.rent) || 0) +
      (Number(selectedExercise.recoveredCharges) || 0) +
      totalOtherReceipts
    : 0;

  const updateOtherReceipt = (
    id: number,
    changes: Partial<OtherReceipt>
  ) => {
    if (!selectedExercise) return;

    const rows = selectedExercise.otherReceipts || [];

    updateSelectedExercise({
      otherReceipts: rows.map((row) =>
        row.id === id ? { ...row, ...changes } : row
      ),
    });
  };

  const addOtherReceipt = () => {
    if (!selectedExercise) return;

    updateSelectedExercise({
      otherReceipts: [
        ...(selectedExercise.otherReceipts || []),
        {
          id: Date.now() + Math.random(),
          label: "",
          amount: 0,
        },
      ],
    });
  };

  const removeOtherReceipt = (id: number) => {
    if (!selectedExercise) return;

    const rows = (
      selectedExercise.otherReceipts || []
    ).filter((row) => row.id !== id);

    updateSelectedExercise({
      otherReceipts: rows.length
        ? rows
        : [{ id: Date.now(), label: "", amount: 0 }],
    });
  };

  return (
    <main className="amort-page">
      <style>{`
        .amort-page {
          width: 100%;
          padding: 8px 0 35px;
          color: #17264d;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 13px;
        }

        .amort-page * {
          box-sizing: border-box;
        }

        .tax-tabs {
          display: flex;
          gap: 8px;
          margin: 0 0 12px;
          border-bottom: 1px solid #dfe7f1;
        }

        .tax-tab {
          padding: 9px 14px;
          border: 0;
          border-bottom: 3px solid transparent;
          background: transparent;
          color: #65738e;
          font: inherit;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .tax-tab.active {
          color: #0876e8;
          border-bottom-color: #0876e8;
        }

        .amort-property-select {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 14px;
          color: #53617b;
        }

        .amort-property-select select,
        .exercise-select {
          width: 230px;
          max-width: 100%;
          min-width: 180px;
          padding: 8px 12px;
          border: 1px solid #dce5f0;
          border-radius: 9px;
          background: white;
          color: #17264d;
          font: inherit;
        }

        .amort-heading {
          margin-bottom: 17px;
        }

        .amort-heading h2 {
          margin: 0;
          color: #14234d;
          font-size: 21px;
        }

        .amort-heading p {
          margin: 4px 0 0;
          color: #687891;
          font-size: 12px;
        }
          .amort-heading-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 17px;
}

.amort-heading-row .amort-heading {
  margin-bottom: 0;
}

.amort-heading-row .amort-report-actions {
  margin: 0;
  flex-shrink: 0;
}

@media (max-width: 650px) {
  .amort-heading-row {
    align-items: flex-start;
    flex-direction: column;
  }
}

        .amort-category {
          margin-bottom: 15px;
          padding: 13px 15px;
          border: 1px solid #e0e7f0;
          border-radius: 13px;
          background: white;
          box-shadow: 0 3px 10px rgba(30, 55, 90, .045);
        }

        .amort-category-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }

        .amort-category-title {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #17264d;
          font-size: 15px;
          font-weight: 750;
        }

        .amort-category-icon {
          display: grid;
          place-items: center;
          flex: 0 0 31px;
          width: 31px;
          height: 31px;
          border-radius: 8px;
          background: #eaf3ff;
          color: #0876e8;
        }

        .amort-category-icon svg,
        .amort-action svg {
          width: 18px;
          height: 18px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .amort-add-button {
          min-height: 32px;
          padding: 0 11px;
          border: 1px solid #d6e6f8;
          border-radius: 8px;
          background: #f5f9ff;
          color: #0870d5;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .amort-empty,
        .exercise-empty {
          padding: 12px 5px;
          color: #8793a6;
          font-size: 12px;
        }

        .amort-item {
          margin-top: 7px;
          padding: 10px 12px;
          border: 1px solid #dce8f7;
          border-radius: 9px;
          background: #eaf1fb;
        }

        .amort-item-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .amort-item-name {
          flex: 1;
          min-width: 0;
          color: #142d52;
          font-size: 13px;
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .amort-item-right {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #174e91;
          font-size: 13px;
          font-weight: 750;
          white-space: nowrap;
        }

        .amort-item-actions {
          display: flex;
          gap: 5px;
        }

        .amort-action,
        .amort-chevron {
          display: grid;
          place-items: center;
          width: 29px;
          height: 29px;
          border: 1px solid #d8e3f0;
          border-radius: 7px;
          background: white;
          color: #60738d;
          cursor: pointer;
        }

        .amort-action.delete:hover {
          color: #bd3d4c;
          background: #fff4f4;
        }

        .amort-chevron {
          font-size: 17px;
        }

        .amort-item-info {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          margin: 6px 0 5px;
          color: #425d7e;
          font-size: 11px;
        }

        .amort-progress {
          display: flex;
          width: 100%;
          height: 12px;
          overflow: hidden;
          border-radius: 20px;
          background: #dce5ef;
        }

        .amort-progress-blue {
          height: 100%;
          background: #2879c9;
        }

        .amort-progress-green {
          height: 100%;
          background: #36a66b;
        }

        .amort-legend {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 6px;
        }

        .amort-legend-item {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #536985;
          font-size: 10px;
        }

        .amort-dot {
          width: 8px;
          height: 8px;
          border-radius: 2px;
        }

        .amort-history {
          margin-top: 10px;
          padding-top: 8px;
          border-top: 1px solid #c6d6eb;
        }

        .amort-history-title {
          margin-bottom: 6px;
          color: #315782;
          font-size: 11px;
          font-weight: 750;
        }

        .amort-history-row,
        .amort-history-total {
          display: grid;
          grid-template-columns: .65fr 1.2fr 1.2fr;
          gap: 5px;
          align-items: center;
          min-height: 27px;
          padding: 4px 6px;
          border-bottom: 1px solid #dce6f1;
          color: #425d7e;
          font-size: 11px;
        }

        .amort-history-head {
          color: #718198;
          font-size: 9px;
          font-weight: 750;
        }

        .amort-history-total {
          border: 0;
          color: #174e91;
          font-weight: 750;
        }

        .exercise-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
          margin-bottom: 9px;
          padding: 8px 11px;
          border: 1px solid #dce8f7;
          border-radius: 11px;
          background: #f2f7ff;
        }

        .exercise-top-title {
          min-width: 120px;
          margin-right: auto;
        }

        .exercise-title {
          color: #14234d;
          font-size: 16px;
          font-weight: 750;
        }

        .exercise-subtitle {
          margin-top: 4px;
          color: #687891;
          font-size: 11px;
        }

        .exercise-selector-group {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 7px;
          color: #53617b;
          font-size: 11px;
        }

        .exercise-selector-group label {
          white-space: nowrap;
        }

        .exercise-create {
          min-height: 35px;
          padding: 0 13px;
          border: 0;
          border-radius: 8px;
          background: #0876e8;
          color: white;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .exercise-select {
          width: 230px;
          max-width: 100%;
          min-width: 160px;
          height: 35px;
        }

        .exercise-delete {
          display: flex;
          align-items: center;
          gap: 6px;
          min-height: 35px;
          padding: 0 11px;
          border: 1px solid #f0cbd0;
          border-radius: 8px;
          background: #fff4f4;
          color: #bd3d4c;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .exercise-delete svg {
          width: 15px;
          height: 15px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
        }

        .exercise-summary {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 9px;
          margin: 0 0 9px;
        }

        .exercise-kpi {
          display: flex;
          align-items: center;
          min-width: 0;
          min-height: 65px;
          padding: 8px 11px;
          border: 1px solid #dce8f7;
          border-radius: 12px;
          background: #e8f3ff;
        }

        .exercise-kpi span {
          display: block;
          color: #536985;
          font-size: 11px;
          font-weight: 700;
        }

        .exercise-kpi strong {
          display: block;
          margin-top: 4px;
          color: #142d52;
          font-size: 19px;
          white-space: nowrap;
        }

        .exercise-kpi.recettes {
          background: #e5f2ff;
          border-color: #d5e9fb;
        }

        .exercise-kpi.recettes strong {
          color: #174e91;
        }

        .exercise-kpi.charges {
          background: #fdeaf1;
          border-color: #f7d8e4;
        }

        .exercise-kpi.charges strong {
          color: #9c2860;
        }

        .exercise-kpi.amortissements {
          background: #eee8ff;
          border-color: #dfd5fa;
        }

        .exercise-kpi.amortissements strong {
          color: #6040b0;
        }

        .exercise-kpi.resultat {
          background: #e2f8ee;
          border-color: #cceedd;
        }

        .exercise-kpi.resultat strong {
          color: #16834d;
        }

        .exercise-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 9px;
        }

        .exercise-tab {
          flex: 1;
          min-width: 0;
          padding: 10px 8px;
          border: 1px solid #dce5f0;
          border-radius: 8px;
          background: white;
          color: #65738e;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .exercise-tab.active {
          border-color: #b9d7f5;
          background: #eaf3ff;
          color: #0876e8;
        }

        .exercise-list {
          padding: 11px;
          border: 1px solid #e0e7f0;
          border-radius: 12px;
          background: white;
        }

        .exercise-list h3 {
          margin: 0 0 5px;
          color: #14234d;
          font-size: 16px;
        }

        .exercise-list > p {
          margin: 0 0 12px;
          color: #687891;
          font-size: 11px;
        }

        .receipt-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 190px;
          align-items: center;
          gap: 9px;
          margin-top: 8px;
        }

        .receipt-row label {
          color: #405775;
          font-size: 12px;
          font-weight: 700;
        }

        .receipt-row input {
          width: 100%;
          min-width: 0;
          height: 36px;
          padding: 7px 9px;
          border: 1px solid #dce5f0;
          border-radius: 8px;
          background: white;
          color: #17264d;
          font: inherit;
        }

        .receipt-row input:focus {
          outline: 2px solid #d6e9ff;
          border-color: #70a9e5;
        }

        .receipt-input-euro {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
        }

        .receipt-input-euro input {
          flex: 1;
          min-width: 0;
          width: 100%;
        }

        .receipt-input-euro span {
          flex: 0 0 auto;
          color: #536985;
          font-weight: 700;
        }

        #exercise-choice {
          appearance: none;
          -webkit-appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2317264d' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 10px center;
          background-size: 12px;
          padding-right: 28px;
        }

        .receipt-remove {
          width: 30px;
          height: 30px;
          border: 1px solid #f0cbd0;
          border-radius: 7px;
          background: #fff4f4;
          color: #bd3d4c;
          cursor: pointer;
          font-size: 17px;
        }

        .receipt-add {
          margin-top: 11px;
          padding: 8px 11px;
          border: 1px solid #d6e6f8;
          border-radius: 8px;
          background: #f5f9ff;
          color: #0870d5;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .receipt-total {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 13px;
          padding: 11px 12px;
          border-radius: 9px;
          background: #e8f2ff;
          color: #174e91;
          font-weight: 750;
        }

        .receipt-note {
          margin-top: 10px;
          color: #7a879a;
          font-size: 10px;
          line-height: 1.5;
        }

        .other-receipt-row {
          grid-template-columns: minmax(0, 1fr) 190px 32px;
        }

        .exercise-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(105px, 145px) minmax(125px, 160px);
          align-items: center;
          gap: 10px;
          margin-top: 7px;
          padding: 9px 10px;
          border: 1px solid #dce8f7;
          border-radius: 9px;
          background: #f0f5fc;
        }

        .exercise-row-name {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          color: #142d52;
          font-weight: 700;
        }

        .exercise-row-name span:last-child {
          overflow-wrap: anywhere;
        }

        .exercise-amount {
          color: #315782;
          text-align: right;
          font-size: 12px;
          font-weight: 700;
        }

        .exercise-retained {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
        }

        .exercise-retained-value {
          min-width: 75px;
          color: #238653;
          font-size: 13px;
          font-weight: 750;
          text-align: right;
        }

        .exercise-edit {
          display: grid;
          place-items: center;
          width: 29px;
          height: 29px;
          border: 1px solid #cfe5d8;
          border-radius: 7px;
          background: white;
          color: #238653;
          cursor: pointer;
        }

        .exercise-edit svg {
          width: 16px;
          height: 16px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
        }

        .exercise-total {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 12px;
          padding: 12px;
          border-radius: 9px;
          background: #e8f2ff;
          color: #174e91;
          font-weight: 750;
        }

        /* Catégories des charges */

        .charges-list > p {
          margin-bottom: 10px;
        }

        .charge-categories {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .charge-category {
          overflow: hidden;
          border: 1px solid #d7e4f3;
          border-radius: 10px;
          background: white;
        }

        .charge-category-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          min-height: 43px;
          padding: 7px 11px;
          border: 0;
          background: #eaf3ff;
          color: #17264d;
          text-align: left;
          cursor: pointer;
        }

        .charge-category-icon {
          display: grid;
          place-items: center;
          flex: 0 0 28px;
          width: 28px;
          height: 28px;
          border-radius: 7px;
          background: #d8eaff;
          color: #0876e8;
          font-size: 16px;
          font-weight: 800;
        }
          .charge-category-icon svg {
  display: block;
  width: 19px;
  height: 19px;
  color: #0876e8;
}

        .charge-category-title {
          flex: 1;
          min-width: 0;
          font-size: 13px;
          font-weight: 750;
        }

        .charge-category-total {
          padding: 5px 10px;
          border: 1px solid #c5dcf5;
          border-radius: 20px;
          background: white;
          color: #174e91;
          font-size: 11px;
          font-weight: 750;
          white-space: nowrap;
        }

        .charge-category-chevron {
          width: 18px;
          color: #0876e8;
          font-size: 18px;
          font-weight: 800;
          text-align: center;
        }

        .charge-category-content {
          padding: 9px 13px 11px;
        }

        .charge-line {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 150px;
          align-items: center;
          gap: 12px;
          min-height: 43px;
          padding: 5px 2px;
        }

        .charge-line-label {
          color: #405775;
          font-size: 12px;
          font-weight: 650;
        }

        .charge-amount-wrap {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .charge-amount-input,
        .charge-label-input {
          width: 100%;
          height: 35px;
          min-width: 0;
          padding: 6px 9px;
          border: 1px solid #dce5f0;
          border-radius: 8px;
          background: white;
          color: #17264d;
          font: inherit;
        }

        .charge-amount-input:focus,
        .charge-label-input:focus {
          outline: 2px solid #d6e9ff;
          border-color: #70a9e5;
        }

        .charge-amount-wrap span {
          color: #536985;
          font-weight: 700;
        }

        .charge-line.custom {
          grid-template-columns: minmax(0, 1fr) 150px 30px;
        }

        .charge-remove {
          width: 29px;
          height: 29px;
          border: 1px solid #f0cbd0;
          border-radius: 7px;
          background: #fff4f4;
          color: #bd3d4c;
          font-size: 17px;
          cursor: pointer;
        }

        .charge-add {
          display: block;
          width: 100%;
          min-height: 34px;
          margin-top: 9px;
          padding: 6px 10px;
          border: 1px solid #d6e6f8;
          border-radius: 8px;
          background: #f2f7ff;
          color: #0870d5;
          text-align: left;
          font-size: 11px;
          font-weight: 750;
          cursor: pointer;
        }

        .charge-category-note {
          margin-top: 7px;
          color: #8a6570;
          font-size: 10px;
        }

        .charge-grand-total {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 11px;
          padding: 11px 12px;
          border-radius: 9px;
          background: #e8f2ff;
          color: #174e91;
          font-weight: 750;
        }

        .exercise-step-empty {
          padding: 18px 10px;
          color: #8793a6;
          text-align: center;
          font-size: 12px;
          line-height: 1.7;
        }

        .amort-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: grid;
          place-items: center;
          padding: 18px;
          background: rgba(23, 38, 77, .38);
          backdrop-filter: blur(3px);
        }

        .amort-modal {
          position: relative;
          width: min(100%, 410px);
          max-height: 90vh;
          overflow-y: auto;
          padding: 23px;
          border: 1px solid #e3eaf3;
          border-radius: 15px;
          background: white;
          box-shadow: 0 15px 45px rgba(23, 38, 77, .18);
        }
          .amort-report-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(23, 38, 77, .45);
  backdrop-filter: blur(3px);
}

.amort-report-modal {
  width: min(1100px, 96vw);
  max-height: 92vh;
  overflow: auto;
  padding: 22px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 15px 45px rgba(23, 38, 77, .2);
}

.amort-report-header,
.amort-report-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.amort-report-header h2 {
  margin: 0;
  color: #17264d;
  font-size: 19px;
}

.amort-report-header p {
  margin: 5px 0 15px;
  color: #687891;
  font-size: 12px;
}

.amort-report-actions {
  margin: 0 0 15px;
}

.amort-report-button,
.amort-report-print-button {
  padding: 10px 15px;
  border: 0;
  border-radius: 8px;
  background: #2879c9;
  color: white;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.amort-report-category {
  margin-top: 20px;
}

.amort-report-category h3 {
  color: #174e91;
  font-size: 15px;
}

.amort-report-item {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid #dce5f0;
  border-radius: 9px;
}

.amort-report-item h4 {
  margin: 0 0 10px;
  color: #17264d;
}

.amort-report-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 20px;
  margin-bottom: 12px;
  color: #536985;
  font-size: 11px;
}

.amort-report-table-wrap {
  overflow-x: auto;
}

.amort-report-item table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}

.amort-report-item th,
.amort-report-item td {
  padding: 8px;
  border: 1px solid #dce5f0;
  text-align: right;
}

.amort-report-item th:first-child,
.amort-report-item td:first-child {
  text-align: left;
}

.amort-report-item th {
  background: #edf4fc;
  color: #315782;
}

.amort-report-footer {
  justify-content: flex-end;
  margin-top: 20px;
}

.amort-report-close-button {
  padding: 10px 15px;
  border: 1px solid #dce5f0;
  border-radius: 8px;
  background: white;
  color: #536985;
  cursor: pointer;
}

@media print {
  body * {
    visibility: hidden !important;
  }

  .amort-report-backdrop,
  .amort-report-backdrop * {
    visibility: visible !important;
  }

  .amort-report-backdrop {
    position: absolute;
    inset: 0;
    display: block;
    padding: 0;
    background: white;
    backdrop-filter: none;
  }

  .amort-report-modal {
    width: 100%;
    max-height: none;
    overflow: visible;
    padding: 0;
    box-shadow: none;
  }

  .amort-report-footer,
  .amort-modal-close {
    display: none !important;
  }

  .amort-report-item {
    break-inside: avoid;
  }
}

        .amort-modal h3 {
          margin: 0 35px 5px 0;
          color: #17264d;
          font-size: 19px;
        }

        .amort-modal-subtitle {
          margin: 0 0 16px;
          color: #8792a5;
          font-size: 12px;
        }

        .amort-modal-close {
          position: absolute;
          top: 15px;
          right: 15px;
          width: 30px;
          height: 30px;
          border: 1px solid #e3eaf1;
          border-radius: 8px;
          background: white;
          color: #64728b;
          font-size: 21px;
          cursor: pointer;
        }

        .amort-modal-category {
          margin-bottom: 14px;
          padding: 9px 11px;
          border-radius: 8px;
          background: #edf5ff;
          color: #176bc3;
          font-size: 12px;
          font-weight: 750;
        }

        .amort-modal label {
          display: block;
          margin: 12px 0 6px;
          color: #40506b;
          font-size: 12px;
          font-weight: 700;
        }

        .amort-modal input,
        .amort-modal select {
          width: 100%;
          min-height: 39px;
          padding: 8px 10px;
          border: 1px solid #dfe6ef;
          border-radius: 8px;
          background: white;
          color: #17264d;
          font: inherit;
        }

        .amort-modal-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .amort-error {
          margin-top: 10px;
          color: #c13c4a;
          font-size: 11px;
        }

        .amort-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 20px;
        }

        .amort-cancel,
        .amort-save {
          min-height: 38px;
          padding: 0 15px;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .amort-cancel {
          border: 1px solid #dfe6ef;
          background: white;
          color: #5b6981;
        }

        .amort-save {
          border: 1px solid #0876e8;
          background: #0876e8;
          color: white;
        }

        .keypad {
          position: fixed;
          z-index: 300;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: min(245px, calc(100vw - 28px));
          padding: 10px;
          border: 1px solid #cbdcf0;
          border-radius: 12px;
          background: #f7faff;
          box-shadow: 0 12px 38px rgba(20, 45, 82, .24);
        }

        .keypad label {
          display: block;
          margin: 0 0 6px;
          color: #405775;
          font-size: 11px;
          font-weight: 700;
        }

        .keypad-display {
          width: 100%;
          min-height: 34px;
          margin-bottom: 7px;
          padding: 5px 8px;
          border: 1px solid #cbd9ea;
          border-radius: 7px;
          background: white;
          color: #142d52;
          font-size: 17px;
          font-weight: 750;
          text-align: right;
        }

        .keypad-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 5px;
        }

        .keypad-grid button {
          min-height: 30px;
          border: 1px solid #d6e2f0;
          border-radius: 6px;
          background: white;
          color: #17365e;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .keypad-grid .keypad-delete {
          background: #fff3f3;
          color: #b94a55;
        }

        .keypad-hint {
          margin-top: 7px;
          color: #78879b;
          font-size: 9px;
          text-align: center;
        }

        @media (max-width: 900px) {
          .exercise-summary {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .tax-tab {
            padding: 10px 8px;
            font-size: 11px;
          }

          .exercise-top {
            align-items: stretch;
          }

          .exercise-top-title {
            width: 100%;
          }

          .exercise-selector-group {
            width: 100%;
          }

          .exercise-selector-group label {
            width: 100%;
          }

          .exercise-select {
            flex: 1;
          }

          .exercise-create {
            width: 100%;
          }

          .exercise-tabs {
            flex-wrap: wrap;
          }

          .exercise-tab {
            min-width: 30%;
          }

          .exercise-row {
            grid-template-columns: minmax(0, 1fr) auto;
          }

          .exercise-amount {
            grid-column: 1;
            text-align: left;
          }

          .exercise-retained {
            grid-column: 2;
            grid-row: 1 / span 2;
          }

          .receipt-row {
            grid-template-columns: minmax(0, 1fr) 105px 30px;
          }

          .other-receipt-row {
            grid-template-columns: minmax(0, 1fr) 105px 30px;
          }

          .charge-line {
            grid-template-columns: minmax(0, 1fr) 125px;
            gap: 7px;
          }

          .charge-line.custom {
            grid-template-columns: minmax(0, 1fr) 110px 28px;
          }

          .charge-category-heading {
            gap: 6px;
            padding: 7px;
          }

          .charge-category-title {
            font-size: 12px;
          }

          .charge-category-total {
            padding: 4px 7px;
            font-size: 10px;
          }

          .amort-item-right {
            gap: 4px;
            font-size: 11px;
          }

          .amort-action {
            width: 26px;
            height: 27px;
          }
        }
      `}</style>

      <div className="tax-tabs">
        <button
          type="button"
          className={`tax-tab ${
            activeTab === "logement" ? "active" : ""
          }`}
          onClick={() => setActiveTab("logement")}
        >
          Mon logement et amortissements
        </button>

        <button
          type="button"
          className={`tax-tab ${
            activeTab === "exercices" ? "active" : ""
          }`}
          onClick={() => setActiveTab("exercices")}
        >
          Mes exercices
        </button>
      </div>

      {activeTab === "logement" ? (
        <>
          {properties.length > 1 && (
            <div className="amort-property-select">
              <label htmlFor="amort-property-choice">
                Logement concerné :
              </label>

              <select
                id="amort-property-choice"
                value={property.id}
                onChange={(event) => {
                  const id = Number(event.target.value);
                  setSelectedPropertyId(id);
                  setExpandedId(null);

                  onSelectProperty(
                    properties.find((item) => item.id === id) ||
                      null
                  );
                }}
              >
                {properties.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="amort-heading-row">
  <div className="amort-heading">
    <h2>Mon logement et amortissements</h2>
    <p>
      Suivi des biens, équipements et travaux amortissables.
    </p>
  </div>

  <div className="amort-report-actions">
    <button
      type="button"
      className="amort-report-button"
      onClick={() => setShowAmortReport(true)}
    >
      Éditer le tableau d'immobilisations et d'amortissements
    </button>
  </div>
</div>
          {categories.map((category) => {
            const categoryItems = propertyItems.filter(
              (item) => item.category === category.name
            );

            return (
              <section
                className="amort-category"
                key={category.name}
              >
                <div className="amort-category-heading">
                  <div className="amort-category-title">
                    <span className="amort-category-icon">
                      <CategoryIcon type={category.icon} />
                    </span>
                    {category.name}
                  </div>

                  <button
                    type="button"
                    className="amort-add-button"
                    onClick={() => openAddModal(category.name)}
                  >
                    + Ajouter un élément
                  </button>
                </div>

                {categoryItems.length === 0 ? (
                  <div className="amort-empty">
                    Aucun élément enregistré dans cette catégorie.
                  </div>
                ) : (
                  categoryItems.map((item) => {
                    const annual = getAnnualAmount(item);
                    const isExpanded = expandedId === item.id;
                    const years = getHistory(item);
                    const validated = Math.min(
                      item.amount,
                      getValidatedTotal(item)
                    );
                    const proposal = getProposal(
                      item,
                      currentYear
                    );
                    const currentYearDeduction = Number(
                      item.deductions?.[String(currentYear)] || 0
                    );

                    const greenAmount = Math.min(
                      Math.max(
                        0,
                        proposal - currentYearDeduction
                      ),
                      Math.max(0, item.amount - validated)
                    );

                    const blueWidth = Math.min(
                      100,
                      (validated / item.amount) * 100
                    );

                    const greenWidth = Math.min(
                      Math.max(0, 100 - blueWidth),
                      (greenAmount / item.amount) * 100
                    );

                    return (
                      <div className="amort-item" key={item.id}>
                        <div className="amort-item-top">
                          <span className="amort-item-name">
                            {item.name}
                          </span>

                          <div className="amort-item-right">
                            {euro(item.amount)}

                            <div className="amort-item-actions">
                              <button
                                type="button"
                                className="amort-action"
                                title="Modifier cet élément"
                                onClick={() => openEditModal(item)}
                              >
                                <EditIcon />
                              </button>

                              <button
                                type="button"
                                className="amort-action delete"
                                title="Supprimer cet élément"
                                onClick={() => deleteItem(item.id)}
                              >
                                <TrashIcon />
                              </button>
                            </div>

                            <button
                              type="button"
                              className="amort-chevron"
                              onClick={() =>
                                setExpandedId(
                                  isExpanded ? null : item.id
                                )
                              }
                              aria-expanded={isExpanded}
                            >
                              {isExpanded ? "⌃" : "⌄"}
                            </button>
                          </div>
                        </div>

                        <div className="amort-item-info">
                          <span>
                            Durée prévue : {item.duration} ans
                          </span>
                          <strong>
                            {Math.round(getProgress(item))} % déduit
                          </strong>
                        </div>

                        <div className="amort-progress">
                          <div
                            className="amort-progress-blue"
                            style={{ width: `${blueWidth}%` }}
                          />
                          <div
                            className="amort-progress-green"
                            style={{ width: `${greenWidth}%` }}
                          />
                        </div>

                        <div className="amort-legend">
                          <span className="amort-legend-item">
                            <span
                              className="amort-dot"
                              style={{ background: "#2879c9" }}
                            />
                            Déjà déduit
                          </span>

                          <span className="amort-legend-item">
                            <span
                              className="amort-dot"
                              style={{ background: "#36a66b" }}
                            />
                            Proposition {currentYear}
                          </span>

                          <span className="amort-legend-item">
                            <span
                              className="amort-dot"
                              style={{ background: "#dce5ef" }}
                            />
                            Reste à amortir
                          </span>
                        </div>

                        {isExpanded && (
                          <div className="amort-history">
                            <div className="amort-history-title">
                              HISTORIQUE DES AMORTISSEMENTS
                            </div>

                            <div className="amort-history-row amort-history-head">
                              <span>ANNÉE</span>
                              <span>COMPTABLE</span>
                              <span>DÉDUIT FISCALEMENT</span>
                            </div>

                            {years.map((year) => {
                              const deduction =
                                item.deductions?.[String(year)];

                              return (
                                <div
                                  className="amort-history-row"
                                  key={year}
                                >
                                  <span>{year}</span>
                                  <span>{euro(annual)}</span>
                                  <span>
                                    {deduction === undefined
                                      ? "Non renseigné"
                                      : euro(deduction)}
                                  </span>
                                </div>
                              );
                            })}

                            <div className="amort-history-total">
                              <span>TOTAL</span>
                              <span>
                                {euro(
                                  Math.min(
                                    item.amount,
                                    annual * years.length
                                  )
                                )}
                              </span>
                              <span>{euro(validated)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </section>
            );
          })}
        </>
      ) : (
        <>
          <section className="exercise-top">
            <div className="exercise-top-title">
              <div className="exercise-title">
                {selectedExercise
                  ? `Exercice ${selectedExercise.year}`
                  : "Mes exercices"}
              </div>

              <div className="exercise-subtitle">
                {selectedExercise
                  ? exerciseProperty.name
                  : "Crée un exercice pour commencer."}
              </div>
            </div>

            {exercises.length > 0 && (
              <div className="exercise-selector-group">
                <label htmlFor="exercise-choice">
                  Consulter ou modifier :
                </label>

                <select
                  id="exercise-choice"
                  className="exercise-select"
                  value={
                    selectedExercise
                      ? `${selectedExercise.year}-${selectedExercise.propertyId}`
                      : ""
                  }
                  onChange={(event) => {
                    const exercise = exercises.find(
                      (item) =>
                        `${item.year}-${item.propertyId}` ===
                        event.target.value
                    );

                    setSelectedExercise(exercise || null);
                    setEditingDeductionId(null);
                    setShowKeypad(false);
                    setExpandedChargeCategories([]);
                  }}
                >
                  <option value="">
                    Choisir un exercice enregistré
                  </option>

                  {exercises
                    .slice()
                    .sort(
                      (a, b) =>
                        b.year - a.year ||
                        a.propertyId - b.propertyId
                    )
                    .map((item) => {
                      const linkedProperty = properties.find(
                        (entry) => entry.id === item.propertyId
                      );

                      return (
                        <option
                          key={`${item.year}-${item.propertyId}`}
                          value={`${item.year}-${item.propertyId}`}
                        >
                          {item.year} –{" "}
                          {linkedProperty?.name || "Logement"}
                        </option>
                      );
                    })}
                </select>

                {selectedExercise && (
                  <button
                    type="button"
                    className="exercise-delete"
                    onClick={deleteExercise}
                  >
                    <TrashIcon />
                    Supprimer
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              className="exercise-create"
              onClick={() => {
                setExerciseYear(String(currentYear));
                setExercisePropertyId(String(selectedPropertyId));
                setShowExerciseModal(true);
              }}
            >
              + Créer un exercice
            </button>
          </section>

          {selectedExercise && (
            <>
              <div className="exercise-summary">
                <div className="exercise-kpi recettes">
                  <div>
                    <span>Recettes</span>
                    <strong>{euro(totalRecipes)}</strong>
                  </div>
                </div>

                <div className="exercise-kpi charges">
                  <div>
                    <span>Charges déductibles</span>
                    <strong>{euro(totalDeductibleCharges)}</strong>
                  </div>
                </div>

                <div className="exercise-kpi amortissements">
                  <div>
                    <span>Amortissements</span>
                    <strong>{euro(totalRetained)}</strong>
                  </div>
                </div>

                <div className="exercise-kpi resultat">
                  <div>
                    <span>Résultat estimé</span>
                    <strong>
                      {euro(
                        totalRecipes -
                          totalDeductibleCharges -
                          totalRetained
                      )}
                    </strong>
                  </div>
                </div>
              </div>

              <div
                className="exercise-tabs"
                role="tablist"
                aria-label="Étapes de l'exercice"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={exerciseStep === "recettes"}
                  className={`exercise-tab ${
                    exerciseStep === "recettes" ? "active" : ""
                  }`}
                  onClick={() => setExerciseStep("recettes")}
                >
                  Mes recettes
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={exerciseStep === "charges"}
                  className={`exercise-tab ${
                    exerciseStep === "charges" ? "active" : ""
                  }`}
                  onClick={() => setExerciseStep("charges")}
                >
                  Mes charges déductibles
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={exerciseStep === "amortissements"}
                  className={`exercise-tab ${
                    exerciseStep === "amortissements"
                      ? "active"
                      : ""
                  }`}
                  onClick={() => setExerciseStep("amortissements")}
                >
                  Mes amortissements
                </button>
              </div>

              {exerciseStep === "recettes" && (
                <section className="exercise-list">
                  <h3>Mes recettes</h3>

                  <p>
                    Renseigne les loyers et les autres sommes perçues
                    pour cet exercice.
                  </p>

                  <div className="receipt-row">
                    <label htmlFor="receipt-rent">
                      Loyers annuels hors charges
                    </label>

                    <div className="receipt-input-euro">
                      <input
                        id="receipt-rent"
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          selectedExercise.rent
                            ? selectedExercise.rent
                            : ""
                        }
                        onChange={(event) =>
                          updateSelectedExercise({
                            rent: numberValue(event.target.value),
                          })
                        }
                      />
                      <span>€</span>
                    </div>
                  </div>

                  <div className="receipt-row">
                    <label htmlFor="receipt-charges">
                      Provisions pour charges
                    </label>

                    <div className="receipt-input-euro">
                      <input
                        id="receipt-charges"
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          selectedExercise.recoveredCharges
                            ? selectedExercise.recoveredCharges
                            : ""
                        }
                        onChange={(event) =>
                          updateSelectedExercise({
                            recoveredCharges: numberValue(
                              event.target.value
                            ),
                          })
                        }
                      />
                      <span>€</span>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      color: "#17264d",
                      fontWeight: 750,
                    }}
                  >
                    Autres recettes
                  </div>

                  {(selectedExercise.otherReceipts || []).map(
                    (receipt, index) => (
                      <div
                        className="receipt-row other-receipt-row"
                        key={receipt.id}
                      >
                        <input
                          aria-label={`Libellé autre recette ${index + 1}`}
                          type="text"
                          placeholder="Libellé (ex. dépôt de garantie)"
                          value={receipt.label}
                          onChange={(event) =>
                            updateOtherReceipt(receipt.id, {
                              label: event.target.value,
                            })
                          }
                        />

                        <input
                          aria-label={`Montant autre recette ${index + 1}`}
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Montant (€)"
                          value={receipt.amount || ""}
                          onChange={(event) =>
                            updateOtherReceipt(receipt.id, {
                              amount: numberValue(event.target.value),
                            })
                          }
                        />

                        <button
                          type="button"
                          className="receipt-remove"
                          title="Supprimer cette ligne"
                          onClick={() =>
                            removeOtherReceipt(receipt.id)
                          }
                        >
                          ×
                        </button>
                      </div>
                    )
                  )}

                  <button
                    type="button"
                    className="receipt-add"
                    onClick={addOtherReceipt}
                  >
                    + Ajouter une autre recette
                  </button>

                  <div className="receipt-total">
                    <span>Total des recettes</span>
                    <span>{euro(totalRecipes)}</span>
                  </div>

                  <div className="receipt-note">
                    Les montants sont enregistrés automatiquement
                    pour cet exercice. Une somme remboursable, comme
                    un dépôt de garantie, doit être distinguée des
                    recettes imposables dans ton suivi fiscal.
                  </div>
                </section>
              )}

              {exerciseStep === "charges" && (
                <section className="exercise-list charges-list">
                  <h3>Mes charges déductibles</h3>

                  <p>
                    Renseigne uniquement les montants que tu souhaites
                    déclarer. Tu peux ajouter une ligne personnalisée
                    dans chaque catégorie.
                  </p>

                  <div className="charge-categories">
                    {chargeCategories.map((category) => {
                      const rows =
                        selectedExercise.charges?.[category.id] || [];

                      const expanded =
                        expandedChargeCategories.includes(category.id);

                      const categoryTotal =
                        getChargeCategoryTotal(category.id);

                      return (
                        <section
                          className={`charge-category ${
                            expanded ? "expanded" : ""
                          }`}
                          key={category.id}
                        >
                          <button
                            type="button"
                            className="charge-category-heading"
                            onClick={() =>
                              toggleChargeCategory(category.id)
                            }
                            aria-expanded={expanded}
                          >
                            <span className="charge-category-icon">
                            <ChargeIcon categoryId={category.id} />
                            </span>

                            <span className="charge-category-title">
                              {category.title}
                            </span>

                            <span className="charge-category-total">
                              Total : {euro(categoryTotal)}
                            </span>

                            <span className="charge-category-chevron">
                              {expanded ? "⌃" : "⌄"}
                            </span>
                          </button>

                          {expanded && (
                            <div className="charge-category-content">
                              {rows.map((line, index) => (
                                <div
                                  className={`charge-line ${
                                    line.custom ? "custom" : ""
                                  }`}
                                  key={line.id}
                                >
                                  {line.custom ? (
                                    <input
                                      className="charge-label-input"
                                      type="text"
                                      aria-label={`Libellé personnalisé ${index + 1}`}
                                      placeholder="Titre de la charge"
                                      value={line.label}
                                      onChange={(event) =>
                                        updateChargeLine(
                                          category.id,
                                          line.id,
                                          {
                                            label: event.target.value,
                                          }
                                        )
                                      }
                                    />
                                  ) : (
                                    <label className="charge-line-label">
                                      {line.label}
                                    </label>
                                  )}

                                  <div className="charge-amount-wrap">
                                    <input
                                      className="charge-amount-input"
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      aria-label={`Montant ${line.label || "charge personnalisée"}`}
                                      value={
                                        line.amount ? line.amount : ""
                                      }
                                      onChange={(event) =>
                                        updateChargeLine(
                                          category.id,
                                          line.id,
                                          {
                                            amount: numberValue(
                                              event.target.value
                                            ),
                                          }
                                        )
                                      }
                                    />
                                    <span>€</span>
                                  </div>

                                  {line.custom && (
                                    <button
                                      type="button"
                                      className="charge-remove"
                                      aria-label="Supprimer cette ligne"
                                      onClick={() =>
                                        removeChargeLine(
                                          category.id,
                                          line.id
                                        )
                                      }
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              ))}

                              <button
                                type="button"
                                className="charge-add"
                                onClick={() =>
                                  addChargeLine(category.id)
                                }
                              >
                                + Ajouter une charge
                              </button>

                              {!category.deductible && (
                                <div className="charge-category-note">
                                  Cette catégorie est suivie à part et
                                  n'est pas incluse dans le total des
                                  charges déductibles.
                                </div>
                              )}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>

                  <div className="charge-grand-total">
                    <span>Total des charges déductibles</span>
                    <strong>{euro(totalDeductibleCharges)}</strong>
                  </div>

                  <div className="receipt-note">
                    Les montants sont enregistrés automatiquement
                    pour le logement et l'exercice sélectionnés.
                    Vérifie leur traitement fiscal selon ton régime
                    avant déclaration.
                  </div>
                </section>
              )}

              {exerciseStep === "amortissements" && (
                <section className="exercise-list">
                  <h3>Mes amortissements</h3>

                  <p>
                    Les éléments sont repris automatiquement depuis
                    « Mon logement et amortissements ». Le montant
                    retenu est modifiable pour l'exercice sélectionné.
                  </p>

                  {exerciseItems.length === 0 ? (
                    <div className="exercise-empty">
                      Aucun amortissement n'a été paramétré pour ce
                      logement.
                      <br />
                      Ajoute tes éléments dans « Mon logement et
                      amortissements ».
                    </div>
                  ) : (
                    exerciseItems.map((item) => {
                      const category = categories.find(
                        (entry) => entry.name === item.category
                      )!;

                      const proposal = getProposal(
                        item,
                        selectedExercise.year
                      );

                      const retained =
                        item.deductions?.[
                          String(selectedExercise.year)
                        ];

                      return (
                        <div
                          className="exercise-row"
                          key={item.id}
                        >
                          <div className="exercise-row-name">
                            <span className="amort-category-icon">
                              <CategoryIcon type={category.icon} />
                            </span>

                            <span title={item.name}>
                              {item.name}
                            </span>
                          </div>

                          <div className="exercise-amount">
                            Proposition : {euro(proposal)}
                          </div>

                          <div className="exercise-retained">
                            <span className="exercise-retained-value">
                              {retained === undefined
                                ? "À renseigner"
                                : euro(retained)}
                            </span>

                            <button
                              type="button"
                              className="exercise-edit"
                              title="Saisir le montant retenu"
                              onClick={() =>
                                openDeductionEditor(item)
                              }
                            >
                              <EditIcon />
                            </button>
                          </div>

                          {editingDeductionId === item.id &&
                            showKeypad && (
                              <div
                                className="keypad"
                                role="dialog"
                                aria-label="Saisie du montant retenu"
                              >
                                <label htmlFor="deduction-input">
                                  Montant retenu pour{" "}
                                  {selectedExercise.year}
                                </label>

                                <input
                                  id="deduction-input"
                                  className="keypad-display"
                                  type="text"
                                  inputMode="decimal"
                                  autoFocus
                                  value={deductionValue}
                                  onChange={(event) =>
                                    setDeductionValue(
                                      event.target.value
                                    )
                                  }
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                      saveDeduction();
                                    }

                                    if (event.key === "Escape") {
                                      closeKeypad();
                                    }
                                  }}
                                  placeholder="0,00"
                                />

                                <div className="keypad-grid">
                                  {[
                                    "7",
                                    "8",
                                    "9",
                                    "4",
                                    "5",
                                    "6",
                                    "1",
                                    "2",
                                    "3",
                                    "0",
                                    ",",
                                    "effacer",
                                  ].map((key) => (
                                    <button
                                      type="button"
                                      key={key}
                                      className={
                                        key === "effacer"
                                          ? "keypad-delete"
                                          : ""
                                      }
                                      onClick={() =>
                                        appendKey(key)
                                      }
                                    >
                                      {key === "effacer"
                                        ? "⌫"
                                        : key}
                                    </button>
                                  ))}
                                </div>

                                <div className="amort-modal-actions">
                                  <button
                                    type="button"
                                    className="amort-cancel"
                                    onClick={closeKeypad}
                                  >
                                    Annuler
                                  </button>

                                  <button
                                    type="button"
                                    className="amort-save"
                                    onClick={saveDeduction}
                                  >
                                    Valider
                                  </button>
                                </div>

                                <div className="keypad-hint">
                                  Tu peux aussi saisir directement au
                                  clavier du Mac.
                                </div>
                              </div>
                            )}
                        </div>
                      );
                    })
                  )}

                  {exerciseItems.length > 0 && (
                    <div className="exercise-total">
                      <span>Total des amortissements retenus</span>
                      <span>{euro(totalRetained)}</span>
                    </div>
                  )}
                </section>
              )}
            </>
          )}

          {!selectedExercise && exercises.length === 0 && (
            <div className="exercise-empty">
              Aucun exercice créé pour le moment.
            </div>
          )}
        </>
      )}

      {showAmortReport && (
  <div
    className="amort-report-backdrop"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        setShowAmortReport(false);
      }
    }}
  >
    <section
      className="amort-report-modal"
      role="dialog"
      aria-modal="true"
    >
      <div className="amort-report-header">
        <div>
          <h2>Tableau des immobilisations et amortissements</h2>
          <p>
            {owner.name} — {property.name}
          </p>
        </div>

        <button
          type="button"
          className="amort-modal-close"
          onClick={() => setShowAmortReport(false)}
        >
          ×
        </button>
      </div>

      <div className="amort-report-content">
        {propertyItems.length === 0 ? (
          <p>Aucun élément immobilisé pour ce logement.</p>
        ) : (
          categories.map((category) => {
            const categoryItems = propertyItems.filter(
              (item) => item.category === category.name
            );

            if (categoryItems.length === 0) return null;

            return (
              <section
                className="amort-report-category"
                key={category.name}
              >
                <h3>{category.name}</h3>

                {categoryItems.map((item) => (
                  <div
                    className="amort-report-item"
                    key={item.id}
                  >
                    <h4>{item.name}</h4>

                    <div className="amort-report-summary">
                      <span>
                        Montant initial :{" "}
                        <strong>{euro(item.amount)}</strong>
                      </span>

                      <span>
                        Durée :{" "}
                        <strong>{item.duration} ans</strong>
                      </span>

                      <span>
                        Total déduit :{" "}
                        <strong>
                          {euro(
                            Math.min(
                              item.amount,
                              getValidatedTotal(item)
                            )
                          )}
                        </strong>
                      </span>

                      <span>
                        Reste à amortir :{" "}
                        <strong>
                          {euro(
                            getRemainingAmountAtYear(
                              item,
                              item.startYear + item.duration - 1
                            )
                          )}
                        </strong>
                      </span>
                    </div>

                    <div className="amort-report-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Année</th>
                            <th>Amortissement comptable</th>
                            <th>Déduction fiscale</th>
                            <th>Cumul déduit</th>
                            <th>Reste à amortir</th>
                          </tr>
                        </thead>

                        <tbody>
                          {getFullHistory(item).map((year) => {
                            const deduction =
                              item.deductions?.[String(year)];

                            return (
                              <tr key={year}>
                                <td>{year}</td>

                                <td>
                                  {euro(getAnnualAmount(item))}
                                </td>

                                <td>
                                  {deduction === undefined
                                    ? "Non renseigné"
                                    : euro(deduction)}
                                </td>

                                <td>
                                  {euro(
                                    getCumulativeDeduction(
                                      item,
                                      year
                                    )
                                  )}
                                </td>

                                <td>
                                  {euro(
                                    getRemainingAmountAtYear(
                                      item,
                                      year
                                    )
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </section>
            );
          })
        )}
      </div>

      <div className="amort-report-footer">
        <button
          type="button"
          className="amort-report-close-button"
          onClick={() => setShowAmortReport(false)}
        >
          Fermer
        </button>

        <button
          type="button"
          className="amort-report-print-button"
          onClick={() => window.print()}
        >
          Imprimer / Enregistrer en PDF
        </button>
      </div>
    </section>
  </div>
)}
      {modalCategory && (
        <div
          className="amort-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            className="amort-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="amort-modal-title"
          >
            <button
              type="button"
              className="amort-modal-close"
              onClick={closeModal}
              aria-label="Fermer"
            >
              ×
            </button>

            <h3 id="amort-modal-title">
              {editingItemId !== null
                ? "Modifier un élément"
                : "Ajouter un élément"}
            </h3>

            <p className="amort-modal-subtitle">
              {editingItemId !== null
                ? "Modifie les informations de cet élément."
                : "Renseigne les informations de cet élément."}
            </p>

            <div className="amort-modal-category">
              {modalCategory}
            </div>

            <label htmlFor="amort-name">Libellé *</label>
            <input
              id="amort-name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. Appartement, réfrigérateur..."
            />

            <label htmlFor="amort-amount">Montant HT (€) *</label>
            <input
              id="amort-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Ex. 8500"
            />

            <div className="amort-modal-grid">
              <div>
                <label htmlFor="amort-duration">
                  Durée prévue (années) *
                </label>
                <input
                  id="amort-duration"
                  type="number"
                  min="1"
                  step="1"
                  value={duration}
                  onChange={(event) =>
                    setDuration(event.target.value)
                  }
                />
              </div>

              <div>
                <label htmlFor="amort-start-year">
                  Exercice de début *
                </label>
                <input
                  id="amort-start-year"
                  type="number"
                  min="1900"
                  max={currentYear + 1}
                  value={startYear}
                  onChange={(event) =>
                    setStartYear(event.target.value)
                  }
                />
              </div>
            </div>

            {error && <div className="amort-error">{error}</div>}

            <div className="amort-modal-actions">
              <button
                type="button"
                className="amort-cancel"
                onClick={closeModal}
              >
                Annuler
              </button>

              <button
                type="button"
                className="amort-save"
                onClick={saveItem}
              >
                {editingItemId !== null
                  ? "Enregistrer les modifications"
                  : "Ajouter"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showExerciseModal && (
        <div
          className="amort-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowExerciseModal(false);
            }
          }}
        >
          <div className="amort-modal" role="dialog" aria-modal="true">
            <button
              type="button"
              className="amort-modal-close"
              onClick={() => setShowExerciseModal(false)}
              aria-label="Fermer"
            >
              ×
            </button>

            <h3>Créer un exercice</h3>

            <p className="amort-modal-subtitle">
              Choisis l'année et le logement concernés. Si cet
              exercice existe déjà, il sera simplement ouvert sans
              créer de doublon.
            </p>

            <label htmlFor="exercise-year">
              Année de l'exercice
            </label>
            <input
              id="exercise-year"
              type="number"
              min="1900"
              max={currentYear + 1}
              value={exerciseYear}
              onChange={(event) =>
                setExerciseYear(event.target.value)
              }
            />

            <label htmlFor="exercise-property">Logement</label>
            <select
              id="exercise-property"
              value={exercisePropertyId}
              onChange={(event) =>
                setExercisePropertyId(event.target.value)
              }
            >
              {properties.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <div className="amort-modal-actions">
              <button
                type="button"
                className="amort-cancel"
                onClick={() => setShowExerciseModal(false)}
              >
                Annuler
              </button>

              <button
                type="button"
                className="amort-save"
                onClick={createExercise}
              >
                Ouvrir cet exercice
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
