import type { Owner, Property, Details, Tenant } from "../../types";

export type Category =
  | "Immobilier"
  | "Mobilier et équipements"
  | "Travaux et rénovation";

export type Amortissement = {
  id: number;
  propertyId: number;
  category: Category;
  name: string;
  amount: number;
  duration: number;
  startYear: number;
  deductions?: Record<string, number>;
};

export type OtherReceipt = {
  id: number;
  label: string;
  amount: number;
};

export type ChargeLine = {
  id: number;
  label: string;
  amount: number;
  custom?: boolean;
};

export type ChargeCategory = {
  id: string;
  title: string;
  icon: string;
  deductible: boolean;
  labels: string[];
};


export type Exercise = {
  year: number;
  propertyId: number;
  rent?: number;
  recoveredCharges?: number;
  otherReceipts?: OtherReceipt[];
  charges?: Record<string, ChargeLine[]>;
};

export type Props = {
  owner: Owner;
  properties: Property[];
  initialProperty: Property | null;
  getDetails: (id: number) => Details;
  tenants: Tenant[];
  onSelectProperty: (property: Property | null) => void;
};

