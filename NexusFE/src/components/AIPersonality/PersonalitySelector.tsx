import React from 'react';
import { useAIStore } from '../../stores/useAIStore.js';

interface PersonalitySelectorProps {
  onSelect?: (personality: string) => void;
  onClose?: () => void;
}

export function PersonalitySelector({ onSelect, onClose }: PersonalitySelectorProps) {
  const { selectedPersonality, setSelectedPersonality, personalities } = useAIStore();

  const handleSelect = (personalityId: string) => {
    setSelectedPersonality(personalityId as any);
    if (onSelect) {
      onSelect(personalityId);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose AI Personality</h2>
        <p className="text-gray-600">Select how you'd like the AI to interact with you</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {personalities.map((personality) => (
          <button
            key={personality.id}
            onClick={() => handleSelect(personality.id)}
            className={`p-4 rounded-lg border-2 transition-all text-left ${
              selectedPersonality === personality.id
                ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 text-lg">{personality.name}</h3>
                <p className="text-sm text-gray-600 mt-1">{personality.description}</p>
              </div>
              {selectedPersonality === personality.id && (
                <div className="ml-2 flex-shrink-0">
                  <div className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-500">
                    <svg className="h-4 w-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
        {onClose && (
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
        )}
        <button
          disabled={!selectedPersonality}
          onClick={() => {
            if (onSelect && selectedPersonality) {
              onSelect(selectedPersonality);
            }
            if (onClose) {
              onClose();
            }
          }}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          Create AI Chat
        </button>
      </div>
    </div>
  );
}

export default PersonalitySelector;

