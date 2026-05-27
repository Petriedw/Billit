import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemRow } from '@/components/ItemRow';
import { PersonChip } from '@/components/PersonChip';
import { PrimaryButton } from '@/components/PrimaryButton';
import { COLORS } from '@/constants/theme';
import { useBillitStore } from '@/store/useBillitStore';
import { formatRand } from '@/utils/money';

const remainingForItem = (item: { quantity: number; claims: { quantity: number }[] }) => (
  Math.max(0, item.quantity - item.claims.reduce((sum, claim) => sum + claim.quantity, 0))
);

const TIP_OPTIONS = [10, 15, 20];

export default function ClaimScreen() {
  const insets = useSafeAreaInsets();
  const {
    receipt,
    people,
    activePerson,
    personTipPercents,
    setActivePerson,
    assignItemQuantity,
    setPersonTipPercent,
  } = useBillitStore();
  const [tipOpen, setTipOpen] = useState(false);
  const [tipValue, setTipValue] = useState('');

  const activePersonIndex = Math.max(0, people.findIndex((person) => person.id === activePerson));
  const currentPerson = people[activePersonIndex] ?? people[0];

  const personItemTotal = useMemo(() => {
    if (!receipt || !currentPerson) return 0;
    return receipt.items.reduce((sum, item) => {
      const quantity = item.claims.find((claim) => claim.personId === currentPerson.id)?.quantity ?? 0;
      const unitPrice = item.quantity > 0 ? item.totalPrice / item.quantity : item.totalPrice;
      return sum + unitPrice * quantity;
    }, 0);
  }, [currentPerson, receipt]);

  if (!receipt || !currentPerson) {
    return (
      <View className="flex-1 items-center justify-center bg-billit-bg px-5">
        <Text className="text-center text-2xl font-bold text-gray-900">No receipt loaded</Text>
        <PrimaryButton title="Start a bill" onPress={() => router.replace('/')} />
      </View>
    );
  }

  const remainingItems = receipt.items.reduce((sum, item) => sum + remainingForItem(item), 0);
  const activeTip = personTipPercents[currentPerson.id] ?? 0;
  const isLastPerson = activePersonIndex === people.length - 1;

  const openTip = () => {
    setTipValue(String(activeTip));
    setTipOpen(true);
  };

  const saveTipAndContinue = () => {
    const nextTip = Number(tipValue.replace(',', '.')) || 0;
    setPersonTipPercent(currentPerson.id, nextTip);
    setTipOpen(false);

    if (!isLastPerson) {
      setActivePerson(people[activePersonIndex + 1].id);
      return;
    }

    if (remainingItems > 0) {
      Alert.alert('Items left', `${remainingItems} item(s) are still unassigned. Finish anyway?`, [
        { text: 'Stay', style: 'cancel' },
        { text: 'Finish', onPress: () => router.push('/summary') },
      ]);
      return;
    }

    router.push('/summary');
  };

  return (
    <View className="flex-1 bg-billit-bg pt-14">
      <View className="px-5 pb-4">
        <Text className="text-3xl font-extrabold text-gray-900">{receipt.restaurantName}</Text>
        <Text className="mt-1 text-gray-500">{receipt.tableNumber ? `Table ${receipt.tableNumber} • ` : ''}Pass the phone around</Text>
      </View>

      <View className="border-y border-gray-200 bg-white py-3">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-5">
          {people.map((person) => <PersonChip key={person.id} person={person} active={person.id === currentPerson.id} />)}
        </ScrollView>
      </View>

      <View className="px-5 pt-5">
        <View className="rounded-3xl p-5" style={{ backgroundColor: currentPerson.color }}>
          <Text className="text-sm font-bold uppercase text-white/80">Current person</Text>
          <Text className="mt-1 text-3xl font-extrabold text-white">{currentPerson.name}</Text>
          <Text className="mt-3 text-white/90">Select only your own item quantities.</Text>
        </View>
      </View>

      <ScrollView className="flex-1 px-5 pt-4" contentContainerStyle={{ paddingBottom: 176 + insets.bottom }}>
        {receipt.items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            people={people}
            activePersonId={currentPerson.id}
            onQuantityChange={(quantity) => assignItemQuantity(item.id, currentPerson.id, quantity)}
          />
        ))}
        <Pressable onPress={() => router.push('/manual')} className="items-center rounded-2xl border border-dashed border-gray-300 bg-white py-4">
          <Text className="font-bold" style={{ color: COLORS.accent }}>+ Add item manually</Text>
        </Pressable>
      </ScrollView>

      <View
        className="absolute bottom-0 left-0 right-0 border-t border-gray-200 bg-white px-5 pt-5"
        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
      >
        <View className="mb-4 flex-row justify-between">
          <Text className="font-bold text-gray-900">{currentPerson.name} items: {formatRand(personItemTotal)}</Text>
          <Text className={remainingItems > 0 ? 'font-bold text-amber-600' : 'font-bold text-emerald-700'}>{remainingItems} left</Text>
        </View>
        <PrimaryButton title={isLastPerson ? 'Add tip and finish' : 'Add tip and pass on'} onPress={openTip} />
      </View>

      <Modal visible={tipOpen} transparent animationType="fade" onRequestClose={() => setTipOpen(false)}>
        <View className="flex-1 justify-center bg-black/40 px-5">
          <View className="rounded-3xl bg-white p-5">
            <Text className="text-2xl font-extrabold text-gray-900">{currentPerson.name} tip</Text>
            <Text className="mt-2 text-gray-500">Enter the tip percentage this person wants to add.</Text>
            <View className="mt-5 flex-row gap-3">
              {TIP_OPTIONS.map((option) => {
                const active = Number(tipValue.replace(',', '.')) === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setTipValue(String(option))}
                    className="flex-1 items-center rounded-2xl border py-3"
                    style={{ borderColor: active ? COLORS.primary : '#E5E7EB', backgroundColor: active ? '#E1F5EE' : '#FFFFFF' }}
                  >
                    <Text className="font-extrabold" style={{ color: active ? COLORS.primary : '#374151' }}>{option}%</Text>
                  </Pressable>
                );
              })}
            </View>
            <View className="mt-5 flex-row items-center rounded-2xl border border-gray-200 px-4">
              <TextInput
                value={tipValue}
                onChangeText={setTipValue}
                keyboardType="decimal-pad"
                autoFocus
                className="flex-1 py-4 text-2xl font-bold text-gray-900"
              />
              <Text className="text-2xl font-bold text-gray-400">%</Text>
            </View>
            <View className="mt-5 flex-row gap-3">
              <Pressable onPress={() => setTipOpen(false)} className="flex-1 items-center rounded-2xl bg-gray-100 py-4">
                <Text className="font-bold text-gray-700">Back</Text>
              </Pressable>
              <Pressable onPress={saveTipAndContinue} className="flex-1 items-center rounded-2xl py-4" style={{ backgroundColor: COLORS.primary }}>
                <Text className="font-bold text-white">{isLastPerson ? 'Finish' : 'Next'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
