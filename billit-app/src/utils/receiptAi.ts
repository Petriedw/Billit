import { LineItem, ParsedReceipt } from '@/types';
import { createId } from './id';
import { round2 } from './money';

type ReceiptAiItem = {
  description?: string;
  quantity?: number;
  unitPrice?: number;
  totalPrice?: number;
};

type ReceiptAiPayload = {
  restaurantName?: string;
  tableNumber?: string;
  items?: ReceiptAiItem[];
  subtotal?: number;
  total?: number;
  warnings?: string[];
  error?: string;
};

const toAmount = (value: unknown, fallback = 0) => {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? round2(number) : fallback;
};

const normalizeReceipt = (payload: ReceiptAiPayload): ParsedReceipt => {
  const items = (payload.items ?? [])
    .reduce<LineItem[]>((items, item) => {
      const quantity = Math.max(1, Math.round(Number(item.quantity) || 1));
      const totalPrice = toAmount(item.totalPrice, toAmount(item.unitPrice) * quantity);
      const unitPrice = toAmount(item.unitPrice, totalPrice / quantity);
      const description = item.description?.trim();

      if (!description || totalPrice <= 0) return items;

      items.push({
        id: createId(),
        description,
        quantity,
        unitPrice,
        totalPrice,
        claimedBy: [],
        claims: [],
        splitEvenly: true,
      });

      return items;
    }, []);

  if (!items.length) throw new Error('No bill items could be detected.');

  const itemTotal = round2(items.reduce((sum, item) => sum + item.totalPrice, 0));
  const subtotal = toAmount(payload.subtotal, itemTotal);
  const total = toAmount(payload.total, subtotal || itemTotal);

  return {
    restaurantName: payload.restaurantName?.trim() || 'Billit Receipt',
    tableNumber: payload.tableNumber?.trim() || undefined,
    items,
    subtotal,
    vatAmount: 0,
    total,
    serviceChargeIncluded: false,
    serviceChargeAmount: 0,
  };
};

export async function extractReceiptFromImage(base64Image: string): Promise<ParsedReceipt> {
  const endpoint = process.env.EXPO_PUBLIC_RECEIPT_AI_ENDPOINT;
  if (!endpoint) {
    throw new Error('Missing EXPO_PUBLIC_RECEIPT_AI_ENDPOINT. Point it at your receipt AI Cloud Run URL.');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64Image,
      mimeType: 'image/jpeg',
    }),
  });

  const payload = await response.json() as ReceiptAiPayload;
  if (!response.ok) {
    throw new Error(payload.error ?? `Receipt scan failed: ${response.status}`);
  }
  if (payload.error) throw new Error(payload.error);

  return normalizeReceipt(payload);
}
