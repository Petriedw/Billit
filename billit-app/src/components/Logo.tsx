import { View, Text } from 'react-native';
import { COLORS } from '@/constants/theme';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <View className="items-center">
      <View className="h-16 w-16 items-center justify-center rounded-3xl" style={{ backgroundColor: COLORS.primary }}>
        <Text className="text-3xl font-bold text-white">B</Text>
      </View>
      {!compact && (
        <>
          <Text className="mt-4 text-4xl font-extrabold" style={{ color: COLORS.text }}>Billit</Text>
          <Text className="mt-2 text-base" style={{ color: COLORS.muted }}>Split the bill, not the friendship</Text>
        </>
      )}
    </View>
  );
}
