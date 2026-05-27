import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { PersonChip } from '@/components/PersonChip';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useBillitStore } from '@/store/useBillitStore';
import { COLORS } from '@/constants/theme';

export default function HomeScreen() {
  const {
    people,
    activePerson,
    savedGroups,
    savedGroupsLoaded,
    addPerson,
    renamePerson,
    removePerson,
    setActivePerson,
    loadDemoReceipt,
    loadSavedGroups,
    applySavedGroup,
    deleteSavedGroup,
  } = useBillitStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');

  useEffect(() => {
    if (!savedGroupsLoaded) void loadSavedGroups();
  }, [loadSavedGroups, savedGroupsLoaded]);

  const openAdd = () => { setEditingId(null); setName(''); setModalOpen(true); };
  const openRename = (id: string, current: string) => { setEditingId(id); setName(current); setModalOpen(true); };
  const save = () => {
    if (editingId) renamePerson(editingId, name);
    else addPerson(name);
    setModalOpen(false);
  };

  return (
    <ScrollView className="flex-1 bg-billit-bg" contentContainerClassName="px-5 pb-10 pt-14">
      <View className="rounded-3xl bg-white p-5 shadow-sm">
        <Text className="text-xl font-bold text-gray-900">Who is dining?</Text>
        <Text className="mt-1 text-sm text-gray-500">Add up to 20 people. Long-press to remove.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-5">
          {people.map((person) => (
            <PersonChip
              key={person.id}
              person={person}
              active={person.id === activePerson}
              onPress={() => { setActivePerson(person.id); openRename(person.id, person.name); }}
              onLongPress={() => Alert.alert('Remove diner?', `Remove ${person.name} from this split?`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => removePerson(person.id) },
              ])}
            />
          ))}
          <Pressable onPress={openAdd} className="h-12 w-12 items-center justify-center rounded-full border border-dashed border-gray-300 bg-gray-50">
            <Text className="text-2xl font-semibold text-gray-700">+</Text>
          </Pressable>
        </ScrollView>
      </View>

      <View className="mt-8 gap-3">
        <PrimaryButton title="Scan receipt" onPress={() => router.push('/scan')} />
        <Pressable onPress={() => router.push('/manual')} className="items-center rounded-2xl border border-gray-200 bg-white px-5 py-4">
          <Text className="font-bold" style={{ color: COLORS.accent }}>Enter receipt manually</Text>
        </Pressable>
        <Pressable onPress={() => { loadDemoReceipt(); router.push('/claim'); }} className="items-center py-2">
          <Text className="text-sm text-gray-500">Use demo receipt for testing</Text>
        </Pressable>
      </View>

      <View className="mt-8 rounded-3xl border border-gray-200 bg-white p-5">
        <Text className="text-base font-bold text-gray-900">Saved groups</Text>
        {savedGroups.length === 0 ? (
          <Text className="mt-2 text-sm leading-6 text-gray-500">Finish a bill to save the people in that group.</Text>
        ) : (
          <View className="mt-4 gap-3">
            {savedGroups.map((group) => (
              <View key={group.id} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text className="font-bold text-gray-900">{group.name}</Text>
                    <Text className="mt-1 text-sm text-gray-500">{group.people.map((person) => person.name).join(', ')}</Text>
                  </View>
                  <Pressable
                    onPress={() => applySavedGroup(group.id)}
                    className="rounded-xl px-4 py-3"
                    style={{ backgroundColor: COLORS.primary }}
                  >
                    <Text className="font-bold text-white">Use</Text>
                  </Pressable>
                </View>
                <Pressable
                  onPress={() => Alert.alert('Delete group?', group.name, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => void deleteSavedGroup(group.id) },
                  ])}
                  className="mt-3 self-start py-1"
                >
                  <Text className="text-sm font-bold" style={{ color: COLORS.error }}>Delete</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View className="flex-1 justify-center bg-black/40 px-5">
          <View className="rounded-3xl bg-white p-5">
            <Text className="text-xl font-bold text-gray-900">{editingId ? 'Rename diner' : 'Add diner'}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name"
              autoFocus
              className="mt-4 rounded-2xl border border-gray-200 px-4 py-3 text-base"
            />
            <View className="mt-5 flex-row gap-3">
              <Pressable onPress={() => setModalOpen(false)} className="flex-1 items-center rounded-2xl bg-gray-100 py-4">
                <Text className="font-bold text-gray-700">Cancel</Text>
              </Pressable>
              <Pressable onPress={save} className="flex-1 items-center rounded-2xl py-4" style={{ backgroundColor: COLORS.primary }}>
                <Text className="font-bold text-white">Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
