export type Person = {
  id: string;
  name: string;
  color: string;
};

export type LineItem = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  claimedBy: string[];
  claims: { personId: string; quantity: number }[];
  splitEvenly: boolean;
};

export type ParsedReceipt = {
  restaurantName: string;
  tableNumber?: string;
  items: LineItem[];
  subtotal: number;
  vatAmount: number;
  total: number;
  serviceChargeIncluded: boolean;
  serviceChargeAmount?: number;
};

export type PersonBreakdown = {
  person: Person;
  itemShares: { itemId: string; description: string; quantity: number; share: number }[];
  itemSubtotal: number;
  tipPercent: number;
  tipAmount: number;
  total: number;
};

export type SavedGroup = {
  id: string;
  name: string;
  people: Person[];
  createdAt: number;
  updatedAt: number;
};
