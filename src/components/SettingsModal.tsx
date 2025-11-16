'use client';

import { SUPPORTED_LANGUAGES, getLanguageName } from '@/lib/lingo-service';

interface SettingsModalProps {
  username: string;
  preferredLanguage: string;
  onLanguageChange: (lang: string) => void;
  onClose: () => void;
  roomId: string;
}

export default function SettingsModal({
  username,
  preferredLanguage,
  onLanguageChange,
  onClose,
  roomId,
}: SettingsModalProps) {
  const handleCopyRoomCode = () => {
    navigator.clipboard.writeText(roomId);
    alert(`Room code copied: ${roomId}`);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ×
          </button>
        </div>

        {/* User Info */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Current User</h3>
          <div className="bg-gray-50 px-4 py-3 rounded-lg text-gray-800 font-medium">
            {username}
          </div>
        </div>

        {/* Room Info */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Room Code</h3>
          <div className="flex gap-2">
            <div className="flex-1 bg-gray-50 px-4 py-3 rounded-lg text-gray-800 font-mono font-medium">
              {roomId}
            </div>
            <button
              onClick={handleCopyRoomCode}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Copy
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Share this code with others to let them join
          </p>
        </div>

        {/* Language Selection */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Preferred Language</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {SUPPORTED_LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => {
                  onLanguageChange(lang.code);
                  onClose();
                }}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  preferredLanguage === lang.code
                    ? 'bg-blue-600 text-white font-medium'
                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                }`}
              >
                {lang.name}
                {preferredLanguage === lang.code && ' ✓'}
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-xs text-blue-800">
            <strong>💡 Tip:</strong> Your preferred language controls what translations you see. Messages are translated using Lingo.dev AI.
          </p>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-medium"
        >
          Close
        </button>
      </div>
    </div>
  );
}
