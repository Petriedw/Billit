import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { PERSON_COLORS } from '@/constants/theme';
import { LineItem, ParsedReceipt, Person, SavedGroup } from '@/types';
import { createId } from '@/utils/id';
import { sampleReceipt } from '@/utils/sampleReceipt';

const SAVED_GROUPS_KEY = 'billit:saved-groups';

const starterPeople: Person[] = [
  { id: createId(), name: 'You', color: PERSON_COLORS[0] },
  { id: createId(), name: 'Friend', color: PERSON_COLORS[1] },
];

type BillitState = {
  sessionId: string;
  restaurantName: string;
  receiptImageUri: string | null;
  people: Person[];
  activePerson: string;
  receipt: ParsedReceipt | null;
  personTipPercents: Record<string, number>;
  savedGroups: SavedGroup[];
  savedGroupsLoaded: boolean;
  addPerson: (name: string) => void;
  renamePerson: (id: string, name: string) => void;
  removePerson: (id: string) => void;
  setActivePerson: (id: string) => void;
  setReceipt: (receipt: ParsedReceipt, imageUri?: string | null) => void;
  loadDemoReceipt: () => void;
  claimItem: (itemId: string, personId: string) => void;
  unclaimItem: (itemId: string, personId: string) => void;
  assignItemQuantity: (itemId: string, personId: string, quantity: number) => void;
  splitItemEvenly: (itemId: string) => void;
  editItem: (itemId: string, changes: Partial<LineItem>) => void;
  addManualItem: (description: string, totalPrice: number, quantity?: number) => void;
  setPersonTipPercent: (personId: string, percent: number) => void;
  loadSavedGroups: () => Promise<void>;
  saveCurrentGroup: (name?: string) => Promise<void>;
  applySavedGroup: (groupId: string) => void;
  deleteSavedGroup: (groupId: string) => Promise<void>;
  resetSession: () => void;
};

const withClaims = (receipt: ParsedReceipt): ParsedReceipt => ({
  ...receipt,
  items: receipt.items.map((item) => ({
    ...item,
    claims: item.claims ?? item.claimedBy.map((personId) => ({ personId, quantity: item.quantity / item.claimedBy.length })),
  })),
});

export const useBillitStore = create<BillitState>((set, get) => ({
  sessionId: createId(),
  restaurantName: '',
  receiptImageUri: null,
  people: starterPeople,
  activePerson: starterPeople[0].id,
  receipt: null,
  personTipPercents: Object.fromEntries(starterPeople.map((person) => [person.id, 0])),
  savedGroups: [],
  savedGroupsLoaded: false,

  addPerson: (name) => set((state) => {
    if (state.people.length >= 20) return state;
    const person = {
      id: createId(),
      name: name.trim() || `Person ${state.people.length + 1}`,
      color: PERSON_COLORS[state.people.length % PERSON_COLORS.length],
    };
    return {
      people: [...state.people, person],
      activePerson: person.id,
      personTipPercents: { ...state.personTipPercents, [person.id]: 0 },
    };
  }),

  renamePerson: (id, name) => set((state) => ({
    people: state.people.map((person) => person.id === id ? { ...person, name: name.trim() || person.name } : person),
  })),

  removePerson: (id) => set((state) => {
    if (state.people.length <= 1) return state;
    const people = state.people.filter((person) => person.id !== id);
    const activePerson = state.activePerson === id ? people[0].id : state.activePerson;
    const { [id]: _removedTip, ...personTipPercents } = state.personTipPercents;
    const receipt = state.receipt ? {
      ...state.receipt,
      items: state.receipt.items.map((item) => ({
        ...item,
        claimedBy: item.claimedBy.filter((claimer) => claimer !== id),
        claims: item.claims.filter((claim) => claim.personId !== id),
      })),
    } : null;
    return { people, activePerson, receipt, personTipPercents };
  }),

  setActivePerson: (id) => set({ activePerson: id }),

  setReceipt: (receipt, imageUri = null) => set((state) => ({
    receipt: withClaims(receipt),
    restaurantName: receipt.restaurantName,
    receiptImageUri: imageUri,
    activePerson: state.people[0]?.id,
    personTipPercents: Object.fromEntries(state.people.map((person) => [person.id, 0])),
  })),

  loadDemoReceipt: () => set((state) => ({
    receipt: withClaims(sampleReceipt),
    restaurantName: sampleReceipt.restaurantName,
    activePerson: state.people[0]?.id,
    personTipPercents: Object.fromEntries(state.people.map((person) => [person.id, 0])),
  })),

  claimItem: (itemId, personId) => set((state) => ({
    receipt: state.receipt ? {
      ...state.receipt,
      items: state.receipt.items.map((item) => {
        if (item.id !== itemId) return item;
        const alreadyClaimed = item.claimedBy.includes(personId);
        const claimedBy = alreadyClaimed ? item.claimedBy.filter((id) => id !== personId) : [...item.claimedBy, personId];
        const claims = alreadyClaimed
          ? item.claims.filter((claim) => claim.personId !== personId)
          : [...item.claims, { personId, quantity: 1 }];
        return { ...item, claimedBy, claims };
      }),
    } : null,
  })),

  unclaimItem: (itemId, personId) => get().claimItem(itemId, personId),

  assignItemQuantity: (itemId, personId, quantity) => set((state) => ({
    receipt: state.receipt ? {
      ...state.receipt,
      items: state.receipt.items.map((item) => {
        if (item.id !== itemId) return item;
        const otherClaims = item.claims.filter((claim) => claim.personId !== personId);
        const usedByOthers = otherClaims.reduce((sum, claim) => sum + claim.quantity, 0);
        const nextQuantity = Math.max(0, Math.min(quantity, item.quantity - usedByOthers));
        const claims = nextQuantity > 0 ? [...otherClaims, { personId, quantity: nextQuantity }] : otherClaims;
        return {
          ...item,
          claims,
          claimedBy: claims.map((claim) => claim.personId),
          splitEvenly: false,
        };
      }),
    } : null,
  })),

  splitItemEvenly: (itemId) => set((state) => ({
    receipt: state.receipt ? {
      ...state.receipt,
      items: state.receipt.items.map((item) => item.id === itemId
        ? {
          ...item,
          claimedBy: state.people.map((person) => person.id),
          claims: state.people.map((person) => ({ personId: person.id, quantity: item.quantity / state.people.length })),
          splitEvenly: true,
        }
        : item),
    } : null,
  })),

  editItem: (itemId, changes) => set((state) => ({
    receipt: state.receipt ? {
      ...state.receipt,
      items: state.receipt.items.map((item) => item.id === itemId ? { ...item, ...changes } : item),
    } : null,
  })),

  addManualItem: (description, totalPrice, quantity = 1) => set((state) => {
    const existing = state.receipt ?? {
      restaurantName: state.restaurantName || 'Manual Billit Receipt',
      items: [],
      subtotal: 0,
      vatAmount: 0,
      total: 0,
      serviceChargeIncluded: false,
    };
    const item: LineItem = {
      id: createId(),
      description: description.trim() || 'Item',
      quantity,
      unitPrice: totalPrice / quantity,
      totalPrice,
      claimedBy: [],
      claims: [],
      splitEvenly: true,
    };
    const items = [...existing.items, item];
    const total = items.reduce((sum, row) => sum + row.totalPrice, 0);
    const vatAmount = total / 1.15 * 0.15;
    return {
      receipt: { ...existing, items, total, vatAmount, subtotal: total - vatAmount },
      restaurantName: existing.restaurantName,
    };
  }),

  setPersonTipPercent: (personId, percent) => set((state) => ({
    personTipPercents: {
      ...state.personTipPercents,
      [personId]: Math.max(0, Math.min(100, percent)),
    },
  })),

  loadSavedGroups: async () => {
    const raw = await AsyncStorage.getItem(SAVED_GROUPS_KEY);
    const savedGroups = raw ? JSON.parse(raw) as SavedGroup[] : [];
    set({ savedGroups, savedGroupsLoaded: true });
  },

  saveCurrentGroup: async (name) => {
    const state = get();
    const now = Date.now();
    const trimmedName = name?.trim();
    const groupName = trimmedName || state.people.map((person) => person.name).join(', ');
    const group: SavedGroup = {
      id: createId(),
      name: groupName || 'Saved group',
      people: state.people.map((person, index) => ({
        ...person,
        color: PERSON_COLORS[index % PERSON_COLORS.length],
      })),
      createdAt: now,
      updatedAt: now,
    };
    const savedGroups = [group, ...state.savedGroups].slice(0, 12);
    await AsyncStorage.setItem(SAVED_GROUPS_KEY, JSON.stringify(savedGroups));
    set({ savedGroups, savedGroupsLoaded: true });
  },

  applySavedGroup: (groupId) => set((state) => {
    const group = state.savedGroups.find((saved) => saved.id === groupId);
    if (!group) return state;
    const people = group.people.map((person, index) => ({
      ...person,
      id: createId(),
      color: PERSON_COLORS[index % PERSON_COLORS.length],
    }));
    return {
      people,
      activePerson: people[0]?.id,
      personTipPercents: Object.fromEntries(people.map((person) => [person.id, 0])),
      receipt: null,
      restaurantName: '',
      receiptImageUri: null,
    };
  }),

  deleteSavedGroup: async (groupId) => {
    const savedGroups = get().savedGroups.filter((group) => group.id !== groupId);
    await AsyncStorage.setItem(SAVED_GROUPS_KEY, JSON.stringify(savedGroups));
    set({ savedGroups });
  },

  resetSession: () => set((state) => ({
    sessionId: createId(),
    restaurantName: '',
    receiptImageUri: null,
    receipt: null,
    personTipPercents: Object.fromEntries(state.people.map((person) => [person.id, 0])),
    activePerson: state.people[0]?.id,
  })),
}));
