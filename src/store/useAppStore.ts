import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: Date;
  isQueryPreview?: boolean;
}

interface SavedChart {
  id: string;
  name: string;
  type: 'BarChart' | 'PieChart' | 'LineChart' | 'AreaChart';
  query: string;
  data: any;
  description?: string;
  timestamp: Date;
}

interface AppState {
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (status: boolean) => void;
  
  refreshInterval: number | null; // null means disabled, otherwise milliseconds
  setRefreshInterval: (interval: number | null) => void;

  isAIOpen: boolean;
  toggleAIAssistant: () => void;

  chatHistory: Message[];
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void;

  savedCharts: SavedChart[];
  addSavedChart: (chart: Omit<SavedChart, 'id' | 'timestamp'>) => void;
  removeSavedChart: (id: string) => void;
  updateChartType: (id: string, type: SavedChart['type']) => void;
  renameChart: (id: string, newName: string) => void;
  updateChartDescription: (id: string, description: string) => void;

  pendingQuery: { query: string; dataset?: string } | null;
  triggerAIQuery: (query: string, dataset?: string) => void;
  clearPendingQuery: () => void;
  
  preferredProvider: string;
  setPreferredProvider: (provider: string) => void;
  activeProviders: { openai: boolean; anthropic: boolean; groq: boolean; gemini: boolean };
  setActiveProviders: (providers: any) => void;
  
  excludeOutliers: boolean;
  setExcludeOutliers: (status: boolean) => void;
  
  isPrinting: boolean;
  setIsPrinting: (status: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      hasCompletedOnboarding: false, // Default to false to show the onboarding flow
      setHasCompletedOnboarding: (status) => set({ hasCompletedOnboarding: status }),

      refreshInterval: null,
      setRefreshInterval: (interval) => set({ refreshInterval: interval }),

      isAIOpen: false,
      toggleAIAssistant: () => set((state) => ({ isAIOpen: !state.isAIOpen })),

      chatHistory: [
        {
          id: "welcome-msg",
          sender: "agent",
          text: "Hi! I can help you analyze your data. Try asking me something like 'Show me the revenue for last month' and I'll generate the query for you.",
          timestamp: new Date()
        }
      ],
      addMessage: (msg) => set((state) => ({
        chatHistory: [
          ...state.chatHistory, 
          { 
            ...msg, 
            id: Math.random().toString(36).substring(7),
            timestamp: new Date()
          }
        ]
      })),
      
      savedCharts: [],
      addSavedChart: (chart) => set((state) => ({
        savedCharts: [
          ...state.savedCharts,
          { 
            ...chart, 
            id: Math.random().toString(36).substring(7), 
            timestamp: new Date() 
          }
        ]
      })),
      removeSavedChart: (id) => set((state) => ({
        savedCharts: state.savedCharts.filter((c) => c.id !== id),
      })),
      updateChartType: (id, type) => set((state) => ({
        savedCharts: state.savedCharts.map((c) => 
          c.id === id ? { ...c, type } : c
        ),
      })),
      renameChart: (id: string, newName: string) => set((state) => ({
        savedCharts: state.savedCharts.map((c) => 
          c.id === id ? { ...c, name: newName } : c
        ),
      })),
      updateChartDescription: (id, description) => set((state) => ({
        savedCharts: state.savedCharts.map((c) => 
          c.id === id ? { ...c, description } : c
        ),
      })),

      pendingQuery: null,
      triggerAIQuery: (query, dataset) => set({ 
        pendingQuery: { query, dataset },
        isAIOpen: true 
      }),
      clearPendingQuery: () => set({ pendingQuery: null }),
      
      preferredProvider: 'gemini',
      setPreferredProvider: (provider) => set({ preferredProvider: provider }),
      activeProviders: { openai: false, anthropic: false, groq: false, gemini: false },
      setActiveProviders: (providers) => set({ activeProviders: providers }),
      
      excludeOutliers: false,
      setExcludeOutliers: (status) => set({ excludeOutliers: status }),
      
      isPrinting: false,
      setIsPrinting: (status) => set({ isPrinting: status }),
    }),
    {
      name: 'clearsight-storage',
      partialize: (state) => {
        const { isPrinting, ...rest } = state;
        return rest;
      },
    }
  )
);
