import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useBillitStore } from '@/store/useBillitStore';
import { COLORS } from '@/constants/theme';
import { formatRand } from '@/utils/money';

export default function ManualScreen() {
  const { receipt, addManualItem } = useBillitStore();
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');

  const add = () => {
    const value = Number(price.replace(',', '.'));
    const qty = Number(quantity) || 1;
    if (!description.trim() || Number.isNaN(value)) return;
    addManualItem(description, value, qty);
    setDescription('');
    setPrice('');
    setQuantity('1');
  };

  return (
    <ScrollView className="flex-1 bg-billit-bg" contentContainerClassName="px-5 pb-10 pt-16">
      <Text className="text-3xl font-extrabold text-gray-900">Manual entry</Text>
      <Text className="mt-2 text-gray-500">Add items when a receipt scan is unclear.</Text>

      <View className="mt-6 rounded-3xl bg-white p-5">
        <TextInput value={description} onChangeText={setDescription} placeholder="Item description" className="rounded-2xl border border-gray-200 px-4 py-4 text-base" />
        <View className="mt-3 flex-row gap-3">
          <TextInput value={price} onChangeText={setPrice} placeholder="Price" keyboardType="decimal-pad" className="flex-1 rounded-2xl border border-gray-200 px-4 py-4 text-base" />
          <TextInput value={quantity} onChangeText={setQuantity} placeholder="Qty" keyboardType="number-pad" className="w-24 rounded-2xl border border-gray-200 px-4 py-4 text-base" />
        </View>
        <Pressable onPress={add} className="mt-4 items-center rounded-2xl py-4" style={{ backgroundColor: COLORS.primary }}>
          <Text className="font-bold text-white">Add item</Text>
        </Pressable>
      </View>

      <View className="mt-6 rounded-3xl bg-white p-5">
        <Text className="text-lg font-bold text-gray-900">Items</Text>
        {receipt?.items.length ? receipt.items.map((item) => (
          <View key={item.id} className="flex-row justify-between border-b border-gray-100 py-3">
            <Text className="flex-1 pr-3 text-gray-700">{item.description} × {item.quantity}</Text>
            <Text className="font-bold text-gray-900">{formatRand(item.totalPrice)}</Text>
          </View>
        )) : <Text className="mt-3 text-gray-500">No items yet.</Text>}
      </View>

      <View className="mt-6">
        <PrimaryButton title="Done — proceed to claim" onPress={() => router.replace('/claim')} disabled={!receipt?.items.length} />
      </View>
    </ScrollView>
  );
}
