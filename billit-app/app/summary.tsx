import { Alert, Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { COLORS } from '@/constants/theme';
import { useBillitStore } from '@/store/useBillitStore';
import { calculateBreakdown } from '@/utils/split';
import { formatRand } from '@/utils/money';

const formatQuantity = (quantity: number) => Number.isInteger(quantity) ? String(quantity) : quantity.toFixed(2);

export default function SummaryScreen() {
  const { receipt, people, personTipPercents, saveCurrentGroup, resetSession } = useBillitStore();
  const [saveOpen, setSaveOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  if (!receipt) return null;

  const breakdown = calculateBreakdown(receipt, people, personTipPercents);
  const itemsTotal = breakdown.reduce((sum, row) => sum + row.total, 0);
  const paymentMessage = breakdown
    .map((row) => `${row.person.name}: ${formatRand(row.total)}`)
    .join('\n');

  const finish = () => {
    setGroupName(people.map((person) => person.name).join(', '));
    setSaveOpen(true);
  };

  const finishWithoutSaving = () => {
    setSaveOpen(false);
    resetSession();
    router.replace('/');
  };

  const saveGroupAndFinish = async () => {
    await saveCurrentGroup(groupName);
    finishWithoutSaving();
  };

  const copyPaymentMessage = async () => {
    await Clipboard.setStringAsync(paymentMessage);
    Alert.alert('Copied', 'Payment message copied.');
  };

  const sendPaymentMessage = () => {
    void Linking.openURL(`whatsapp://send?text=${encodeURIComponent(paymentMessage)}`);
  };

  return (
    <View className="flex-1 bg-billit-bg">
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-10 pt-16">
        <View className="rounded-3xl p-5" style={{ backgroundColor: COLORS.primary }}>
        <Text className="text-lg font-bold text-white">{receipt.restaurantName}</Text>
        <Text className="mt-1 text-white/80">{people.length} diners</Text>
        <Text className="mt-5 text-white/80">Total with personal tips</Text>
        <Text className="text-4xl font-extrabold text-white">{formatRand(itemsTotal)}</Text>
        <Text className="mt-3 text-white/80">Each person chose their own tip.</Text>
        </View>

        <View className="mt-5 gap-4">
        {breakdown.map((row, index) => (
          <View key={row.person.id} className="rounded-3xl border bg-white p-5" style={{ borderColor: index === 0 ? COLORS.primary : '#E5E7EB' }}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="mr-3 h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: row.person.color }}>
                  <Text className="text-lg font-bold text-white">{row.person.name.slice(0, 1).toUpperCase()}</Text>
                </View>
                <View>
                  <Text className="text-lg font-bold text-gray-900">{row.person.name}</Text>
                  <Text className="text-sm text-gray-500">{row.itemShares.length} item portion(s)</Text>
                </View>
              </View>
              <Text className="text-2xl font-extrabold" style={{ color: COLORS.primary }}>{formatRand(row.total)}</Text>
            </View>

            <View className="mt-4 border-t border-gray-100 pt-3">
              {row.itemShares.map((item) => (
                <View key={`${row.person.id}-${item.itemId}-${item.description}`} className="flex-row justify-between py-1">
                  <Text className="flex-1 pr-3 text-gray-600">• {formatQuantity(item.quantity)} x {item.description}</Text>
                  <Text className="font-medium text-gray-900">{formatRand(item.share)}</Text>
                </View>
              ))}
              <View className="mt-3 border-t border-gray-100 pt-3">
                <View className="flex-row justify-between py-1">
                  <Text className="text-gray-500">Items</Text>
                  <Text className="font-semibold text-gray-900">{formatRand(row.itemSubtotal)}</Text>
                </View>
                <View className="flex-row justify-between py-1">
                  <Text className="text-gray-500">Tip ({row.tipPercent}%)</Text>
                  <Text className="font-semibold text-gray-900">{formatRand(row.tipAmount)}</Text>
                </View>
                <View className="mt-2 flex-row justify-between">
                  <Text className="font-bold text-gray-900">Total</Text>
                  <Text className="font-bold text-gray-900">{formatRand(row.total)}</Text>
                </View>
              </View>
            </View>
          </View>
        ))}
        </View>

        <View className="mt-6 rounded-3xl border border-gray-200 bg-white p-5">
          <Text className="text-base font-bold text-gray-900">WhatsApp message</Text>
          <View className="mt-3 rounded-2xl bg-gray-50 p-4">
            <Text className="leading-6 text-gray-800">{paymentMessage}</Text>
          </View>
          <View className="mt-4 flex-row gap-3">
            <Pressable onPress={() => void copyPaymentMessage()} className="flex-1 items-center rounded-2xl border border-gray-200 bg-white py-4">
              <Text className="font-bold text-gray-800">Copy</Text>
            </Pressable>
            <Pressable onPress={sendPaymentMessage} className="flex-1 items-center rounded-2xl py-4" style={{ backgroundColor: COLORS.primary }}>
              <Text className="font-bold text-white">WhatsApp</Text>
            </Pressable>
          </View>
        </View>

        <View className="mt-6 gap-3">
        <Pressable onPress={finish} className="items-center py-4">
          <Text className="font-bold" style={{ color: COLORS.error }}>Finish bill</Text>
        </Pressable>
        </View>
      </ScrollView>

      <Modal visible={saveOpen} transparent animationType="fade" onRequestClose={() => setSaveOpen(false)}>
        <View className="flex-1 justify-center bg-black/40 px-5">
          <View className="rounded-3xl bg-white p-5">
            <Text className="text-2xl font-extrabold text-gray-900">Save this group?</Text>
            <Text className="mt-2 text-gray-500">Keep these people available for the next bill.</Text>
            <TextInput
              value={groupName}
              onChangeText={setGroupName}
              placeholder="Group name"
              className="mt-5 rounded-2xl border border-gray-200 px-4 py-3 text-base"
            />
            <View className="mt-5 flex-row gap-3">
              <Pressable onPress={finishWithoutSaving} className="flex-1 items-center rounded-2xl bg-gray-100 py-4">
                <Text className="font-bold text-gray-700">Skip</Text>
              </Pressable>
              <Pressable onPress={() => void saveGroupAndFinish()} className="flex-1 items-center rounded-2xl py-4" style={{ backgroundColor: COLORS.primary }}>
                <Text className="font-bold text-white">Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
