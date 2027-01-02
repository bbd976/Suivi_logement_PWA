import type { Category, ChargeCategory, ChargeLine } from "../types";

export const chargeCategories: ChargeCategory[] = [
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

export function createDefaultCharges(): Record<string, ChargeLine[]> {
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

export const categories: {
  name: Category;
  icon: "house" | "sofa" | "hammer";
}[] = [
  { name: "Immobilier", icon: "house" },
  { name: "Mobilier et équipements", icon: "sofa" },
  { name: "Travaux et rénovation", icon: "hammer" },
];
