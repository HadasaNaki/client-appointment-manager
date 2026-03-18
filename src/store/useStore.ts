import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Client {
  id: string;
  name: string;
  phone?: string;
  notes?: string;
  favoriteColor?: string;
}

export interface Appointment {
  id: string;
  clientId: string;
  date: string; // YYYY-MM-DD format
  time: string; // HH:mm
  durationMinutes: number; 
  status: 'PENDING' | 'DONE';
  price?: number;
  notificationId?: string;
  isConfirmed?: boolean;
}

export interface MaaserState {
  clients: Client[];
  appointments: Appointment[];
  accumulatedMaaserIncome: number;
  accumulatedMaaserExpenses: number;

  actions: {
    addClient: (client: Omit<Client, 'id'>) => string;
    addAppointment: (app: Omit<Appointment, 'id'>) => void;
    updateAppointment: (id: string, appData: Partial<Appointment>) => void;
    deleteAppointment: (id: string) => void;
    completeAppointment: (appId: string, finalPrice: number) => void;
    clearMaaser: () => void;
    addExpense: (amount: number) => void;
  };
}

const generateId = () => Math.random().toString(36).substring(2, 9);

export const useStore = create<MaaserState>()(
  persist(
    (set) => ({
      clients: [],
      appointments: [],
      accumulatedMaaserIncome: 0,
      accumulatedMaaserExpenses: 0,

      actions: {
        addClient: (client) => {
      const id = generateId();
      set((state) => ({
        clients: [...state.clients, { ...client, id }],
      }));
      return id;
    },

    addAppointment: (app) =>
      set((state) => ({
        appointments: [...state.appointments, { ...app, id: generateId() }],
      })),

    updateAppointment: (id, appData) =>
      set((state) => ({
        appointments: state.appointments.map(app => 
          app.id === id ? { ...app, ...appData } : app
        )
      })),

    deleteAppointment: (id) =>
      set((state) => ({
        appointments: state.appointments.filter(app => app.id !== id)
      })),

    completeAppointment: (appId, finalPrice) =>
      set((state) => {
        const appointmentIndex = state.appointments.findIndex((a) => a.id === appId);
        if (appointmentIndex === -1) return state;

        const updatedAppointments = [...state.appointments];
        const oldApp = updatedAppointments[appointmentIndex];

        // Ensure we don't double count if completing an already completed appointment
        const amountToAdd = oldApp.status === 'DONE' ? (finalPrice - (oldApp.price || 0)) : finalPrice;

        updatedAppointments[appointmentIndex] = {
          ...oldApp,
          status: 'DONE',
          price: finalPrice,
        };

        return {
          appointments: updatedAppointments,
          accumulatedMaaserIncome: state.accumulatedMaaserIncome + amountToAdd,
        };
      }),

    addExpense: (amount: number) =>
      set((state) => ({
        accumulatedMaaserExpenses: state.accumulatedMaaserExpenses + amount,
      })),

    clearMaaser: () =>
      set({
        accumulatedMaaserIncome: 0,
        accumulatedMaaserExpenses: 0,
      }),
  },
}),
    {
      name: 'mahasrot-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        clients: state.clients,
        appointments: state.appointments,
        accumulatedMaaserIncome: state.accumulatedMaaserIncome,
        accumulatedMaaserExpenses: state.accumulatedMaaserExpenses,
      }),
    }
  )
);
