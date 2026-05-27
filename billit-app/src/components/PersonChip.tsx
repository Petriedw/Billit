import { Pressable, Text, View } from 'react-native';
import { Person } from '@/types';

export function PersonChip({ person, active, onPress, onLongPress }: {
  person: Person;
  active?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      className={`mr-3 flex-row items-center rounded-full border px-3 py-2 ${active ? 'bg-white' : 'bg-gray-50 opacity-70'}`}
      style={{ borderColor: active ? person.color : '#E5E7EB' }}
    >
      <View className="mr-2 h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: person.color }}>
        <Text className="font-bold text-white">{person.name.slice(0, 1).toUpperCase()}</Text>
      </View>
      <Text className="font-semibold text-gray-900">{person.name}</Text>
    </Pressable>
  );
}
