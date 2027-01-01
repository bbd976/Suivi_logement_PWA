export type Owner = {
  id: number;
  name: string;
  address?: string;
  photo?: string;
};

export type Property = {
  id: number;
  ownerId: number;
  name: string;
  address: string;
  tenant: string;
  photo?: string;
};

export type Work = {
  id: number;
  date: string;
  description: string;
  cost: number;
  invoice?: string;
  invoiceName?: string;
};

export type DPE = {
  id: number;
  date: string;
  rating: string;
  consumption: string;
  emissions: string;
};

export type Details = {
  rooms: string;
  surface: string;
  apartmentNumber: string;
  cellarNumber: string;
  monthlyRent: string;
  annualCharges: string;
  remainingPayments: string;
  creditDueDay: string;
  creditLastProcessedMonth: string;
  tenantTransferDay: string;
  dpeHistory: DPE[];
  photos: string[];
  works: Work[];
};

export type Modal =
  | { type: "owner"; item?: Owner }
  | { type: "property"; item?: Property }
  | { type: "deleteOwner"; item: Owner }
  | { type: "deleteProperty"; item: Property }
  | null;

export type Tenant = {
  id: number;
  ownerId: number;
  propertyId: number;
  firstName: string;
  lastName: string;
  postalAddress: string;
  phone: string;
  email: string;
  entryDate: string;
  exitDate: string;
  status: "active" | "former";
};