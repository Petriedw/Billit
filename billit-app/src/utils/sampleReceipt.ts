import { ParsedReceipt } from '@/types';
import { createId } from './id';

export const sampleReceipt: ParsedReceipt = {
  restaurantName: 'Cattle Baron V&A',
  tableNumber: '12',
  items: [
    {
      id: createId(),
      description: 'Sirloin 300g',
      quantity: 1,
      unitPrice: 245,
      totalPrice: 245,
      claimedBy: [],
      claims: [],
      splitEvenly: true,
    },
    {
      id: createId(),
      description: 'Craft Beer',
      quantity: 2,
      unitPrice: 60,
      totalPrice: 120,
      claimedBy: [],
      claims: [],
      splitEvenly: true,
    },
    {
      id: createId(),
      description: 'Chicken Schnitzel',
      quantity: 1,
      unitPrice: 175,
      totalPrice: 175,
      claimedBy: [],
      claims: [],
      splitEvenly: true,
    },
  ],
  subtotal: 540,
  vatAmount: 0,
  total: 540,
  serviceChargeIncluded: false,
  serviceChargeAmount: 0,
};
