import { Pressable, Text } from 'react-native';
import { COLORS } from '@/constants/theme';

export function PrimaryButton({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className="items-center rounded-2xl px-5 py-4"
      style={{ backgroundColor: disabled ? '#CBD5E1' : COLORS.primary }}
    >
      <Text className="text-base font-bold text-white">{title}</Text>
    </Pressable>
  );
}
