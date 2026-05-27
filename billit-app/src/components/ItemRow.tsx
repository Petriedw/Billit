import { Pressable, Text, View } from 'react-native';
import { LineItem, Person } from '@/types';
import { formatRand } from '@/utils/money';
import { COLORS } from '@/constants/theme';

const formatQuantity = (quantity: number) => Number.isInteger(quantity) ? String(quantity) : quantity.toFixed(2);

export function ItemRow({ item, people, activePersonId, onQuantityChange }: {
  item: LineItem;
  people: Person[];
  activePersonId: string;
  onQuantityChange: (quantity: number) => void;
}) {
  const claims = item.claims ?? [];
  const mine = claims.find((claim) => claim.personId === activePersonId)?.quantity ?? 0;
  const claimedByOthers = claims
    .filter((claim) => claim.personId !== activePersonId)
    .reduce((sum, claim) => sum + claim.quantity, 0);
  const remaining = Math.max(0, item.quantity - claimedByOthers - mine);
  const activePerson = people.find((person) => person.id === activePersonId);
  const unitPrice = item.quantity > 0 ? item.totalPrice / item.quantity : item.totalPrice;

  if (remaining <= 0 && mine <= 0) return null;

  return (
    <View className="mb-3 rounded-2xl border border-gray-200 bg-white p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-base font-semibold text-gray-900">{item.description}</Text>
          <Text className="mt-1 text-sm text-gray-500">
            {formatQuantity(remaining)} left • {formatRand(unitPrice)} each
          </Text>
          {mine > 0 && (
            <Text className="mt-1 text-sm font-semibold" style={{ color: COLORS.primary }}>
              {activePerson?.name ?? 'Current person'} has {formatQuantity(mine)}
            </Text>
          )}
        </View>
        <Text className="text-base font-bold text-gray-900" style={{ fontVariant: ['tabular-nums'] }}>
          {formatRand(unitPrice * mine)}
        </Text>
      </View>

      <View className="mt-4 flex-row items-center justify-end gap-3">
        <Pressable
          disabled={mine <= 0}
          onPress={() => onQuantityChange(mine - 1)}
          className="h-11 w-11 items-center justify-center rounded-full border"
          style={{ borderColor: mine <= 0 ? '#E5E7EB' : COLORS.primary, opacity: mine <= 0 ? 0.4 : 1 }}
        >
          <Text className="text-2xl font-bold" style={{ color: COLORS.primary }}>-</Text>
        </Pressable>
        <View className="h-11 min-w-14 items-center justify-center rounded-xl bg-gray-100 px-4">
          <Text className="text-lg font-extrabold text-gray-900">{formatQuantity(mine)}</Text>
        </View>
        <Pressable
          disabled={remaining <= 0}
          onPress={() => onQuantityChange(mine + 1)}
          className="h-11 w-11 items-center justify-center rounded-full"
          style={{ backgroundColor: remaining <= 0 ? '#E5E7EB' : COLORS.primary }}
        >
          <Text className="text-2xl font-bold text-white">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
