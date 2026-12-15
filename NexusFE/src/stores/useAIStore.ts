import { create } from 'zustand';

type AIPersonality = 'assistant' | 'mentor' | 'creative' | 'analyst';

interface AIPersonalityOption {
  id: AIPersonality;
  name: string;
  description: string;
}

interface AIStore {
  selectedPersonality: AIPersonality | null;
  rateLimitRemaining: number;
  rateLimitResetAt: Date | null;
  personalities: AIPersonalityOption[];
  setSelectedPersonality: (personality: AIPersonality | null) => void;
  updateRateLimit: (remaining: number, resetAt: Date | null) => void;
  resetPersonality: () => void;
}

const personalities: AIPersonalityOption[] = [
  {
    id: 'assistant',
    name: 'Assistant',
    description: 'Helpful & informative answers to any question',
  },
  {
    id: 'mentor',
    name: 'Mentor',
    description: 'Educational & teaching-focused guidance',
  },
  {
    id: 'creative',
    name: 'Creative',
    description: 'Imaginative & artistic thinking',
  },
  {
    id: 'analyst',
    name: 'Analyst',
    description: 'Data-driven & logical analysis',
  },
];

export const useAIStore = create<AIStore>((set) => ({
  selectedPersonality: null,
  rateLimitRemaining: 60,
  rateLimitResetAt: null,
  personalities,

  setSelectedPersonality: (personality: AIPersonality | null) => {
    set({ selectedPersonality: personality });
  },

  updateRateLimit: (remaining: number, resetAt: Date | null) => {
    set({
      rateLimitRemaining: remaining,
      rateLimitResetAt: resetAt,
    });
  },

  resetPersonality: () => {
    set({
      selectedPersonality: null,
      rateLimitRemaining: 60,
      rateLimitResetAt: null,
    });
  },
}));
