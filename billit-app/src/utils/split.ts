import { ParsedReceipt, Person, PersonBreakdown } from '@/types';
import { round2 } from './money';

export function calculateBreakdown(
  receipt: ParsedReceipt,
  people: Person[],
  personTipPercents: Record<string, number> = {},
): PersonBreakdown[] {
  const itemTotalsByPerson = new Map<string, number>();
  const itemSharesByPerson = new Map<string, PersonBreakdown['itemShares']>();

  people.forEach((person) => {
    itemTotalsByPerson.set(person.id, 0);
    itemSharesByPerson.set(person.id, []);
  });

  receipt.items.forEach((item) => {
    const claims = item.claims ?? item.claimedBy.map((personId) => ({ personId, quantity: item.quantity / item.claimedBy.length }));
    if (claims.length === 0) return;
    const unitPrice = item.quantity > 0 ? item.totalPrice / item.quantity : item.totalPrice;

    claims.forEach((claim) => {
      const assignedShare = round2(unitPrice * claim.quantity);
      const personId = claim.personId;
      itemTotalsByPerson.set(personId, round2((itemTotalsByPerson.get(personId) ?? 0) + assignedShare));
      itemSharesByPerson.get(personId)?.push({
        itemId: item.id,
        description: item.description,
        quantity: claim.quantity,
        share: assignedShare,
      });
    });
  });

  return people.map((person) => {
    const itemSubtotal = round2(itemTotalsByPerson.get(person.id) ?? 0);
    const tipPercent = personTipPercents[person.id] ?? 0;
    const tipAmount = round2(itemSubtotal * (tipPercent / 100));

    return {
      person,
      itemShares: itemSharesByPerson.get(person.id) ?? [],
      itemSubtotal,
      tipPercent,
      tipAmount,
      total: round2(itemSubtotal + tipAmount),
    };
  });
}
