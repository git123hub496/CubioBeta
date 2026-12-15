import React, { useState, useEffect, useCallback } from 'react';
import { GameMap, AvatarConfig, AppView } from './types';
import { TitleScreen } from './components/TitleScreen';
import { LevelEditor } from './components/LevelEditor';
import { GameCanvas } from './components/GameCanvas';
import { ExploreView } from './components/ExploreView';
import { VictoryModal } from './components/VictoryModal';
import { AddonRequirementModal } from './components/AddonRequirementModal';
import { isHalloweenEnabled } from './services/addonService';
import { DEFAULT_MAPS } from './services/defaultMaps';
import { fetchMapById, incrementMapPlays, incrementMapClears, saveLocalMap, getRandomMap } from './services/mapStorage';
import { testConnection } from './firebase';

const AVATAR_STORAGE_KEY = 'cag_player_avatar';

export default function App() {
  // Player avatar state (White square by default per prompt)
  const [avatar, setAvatar] = useState<AvatarConfig>(() => {
    try {
      const saved = localStorage.getItem(AVATAR_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      name: 'White Square',
      color: '#ffffff',
      eyeStyle: 'normal',
      hat: 'none',
      trail: 'none',
    };
  });

  // App navigation state
  const [currentView, setCurrentView] = useState<AppView>('title');
  const [activeMap, setActiveMap] = useState<GameMap>(DEFAULT_MAPS[0]);
  const [editorMap, setEditorMap] = useState<GameMap | null>(null);
  const [isVerificationMode, setIsVerificationMode] = useState(false);
  const [requiredAddonMap, setRequiredAddonMap] = useState<GameMap | null>(null);

  // Victory modal state
  const [victoryData, setVictoryData] = useState<{
    show: boolean;
    clearTimeMs: number;
    deaths: number;
  } | null>(null);

  // Save avatar changes to localStorage
  const handleUpdateAvatar = (updated: AvatarConfig) => {
    setAvatar(updated);
    try {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  // Test Firebase connection on initial mount
  useEffect(() => {
    testConnection().then((connected) => {
      if (connected) {
        console.log('Connected to Firebase Firestore successfully.');
      }
    });
  }, []);

  const startPlaying = (map: GameMap) => {
    setActiveMap(map);
    setIsVerificationMode(false);
    setVictoryData(null);
    setCurrentView('play');
    window.location.hash = `/play/${map.id}`;
    incrementMapPlays(map.id);
  };

  // Launch Map in Play mode with Addon requirement verification
  const handlePlayMap = (map: GameMap) => {
    const requiresHalloween =
      map.theme === 'Halloween' ||
      (map.elements && map.elements.some((e) => e.type === 'pumpkin' || e.type === 'jackolantern'));

    if (requiresHalloween && !isHalloweenEnabled()) {
      setRequiredAddonMap(map);
      return;
    }

    startPlaying(map);
  };

  // Handle URL Hash navigation: #/play/[id] or ?play=[id]
  const handleHashChange = useCallback(async () => {
    const hash = window.location.hash;
    const urlParams = new URLSearchParams(window.location.search);
    let targetId: string | null = null;

    if (hash.startsWith('#/play/')) {
      targetId = hash.replace('#/play/', '').trim();
    } else if (hash.startsWith('#play/')) {
      targetId = hash.replace('#play/', '').trim();
    } else if (urlParams.get('play')) {
      targetId = urlParams.get('play')!.trim();
    }

    if (targetId) {
      const map = await fetchMapById(targetId);
      if (map) {
        handlePlayMap(map);
      }
    }
  }, []);

  useEffect(() => {
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [handleHashChange]);

  // Play a random existing map and continue playing another
  const handlePlayRandomMap = useCallback(async (excludeId?: string) => {
    const randomMap = await getRandomMap(excludeId);
    handlePlayMap(randomMap);
  }, []);

  // Keyboard shortcut: when user presses 'k' or 'K' on title screen, pick random map and play
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'k' || e.key === 'K') {
        if (currentView === 'title') {
          e.preventDefault();
          handlePlayRandomMap();
        } else if (currentView === 'play' && !isVerificationMode) {
          e.preventDefault();
          handlePlayRandomMap(activeMap.id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentView, isVerificationMode, activeMap.id, handlePlayRandomMap]);

  // Launch Map in Verification mode from Editor
  const handleTestPlayFromEditor = (map: GameMap, verification: boolean) => {
    setEditorMap(map);
    setActiveMap(map);
    setIsVerificationMode(verification);
    setVictoryData(null);
    setCurrentView('play');
  };

  // Level Cleared Handler
  const handleVictory = (clearTimeMs: number, deaths: number) => {
    if (isVerificationMode && editorMap) {
      // Mark level as verified!
      const verifiedMap: GameMap = {
        ...editorMap,
        verified: true,
        verifiedTimeMs: clearTimeMs,
      };
      setEditorMap(verifiedMap);
      saveLocalMap(verifiedMap);
    } else if (!isVerificationMode) {
      incrementMapClears(activeMap.id);
    }

    setVictoryData({
      show: true,
      clearTimeMs,
      deaths,
    });
  };

  return (
    <div className={`w-screen h-screen ${currentView === 'explore' ? 'overflow-y-auto' : 'overflow-hidden'} bg-black font-sans`}>
      {/* 1. Title / Home Screen */}
      {currentView === 'title' && (
        <TitleScreen
          avatar={avatar}
          onUpdateAvatar={handleUpdateAvatar}
          onStartEditor={(mapToOpen?: GameMap | null) => {
            setEditorMap(mapToOpen || null);
            setCurrentView('editor');
          }}
          onExplore={() => {
            setCurrentView('explore');
          }}
          onPlayRandom={() => {
            handlePlayRandomMap();
          }}
        />
      )}

      {/* 2. Map Editor */}
      {currentView === 'editor' && (
        <LevelEditor
          initialMap={editorMap}
          avatar={avatar}
          onExit={() => {
            window.location.hash = '';
            setCurrentView('title');
          }}
          onTestPlay={(mapToTest, verification) => {
            handleTestPlayFromEditor(mapToTest, verification);
          }}
        />
      )}

      {/* 3. Game Play Screen */}
      {currentView === 'play' && (
        <GameCanvas
          map={activeMap}
          avatar={avatar}
          isVerificationMode={isVerificationMode}
          onVictory={handleVictory}
          onPlayAnother={() => {
            handlePlayRandomMap(activeMap.id);
          }}
          onExit={() => {
            if (isVerificationMode) {
              setCurrentView('editor');
            } else {
              window.location.hash = '';
              setCurrentView('title');
            }
          }}
        />
      )}

      {/* 4. Explore Community Maps */}
      {currentView === 'explore' && (
        <ExploreView
          avatar={avatar}
          onPlayMap={handlePlayMap}
          onBack={() => {
            window.location.hash = '';
            setCurrentView('title');
          }}
          onEditMap={(mapToEdit) => {
            setEditorMap(mapToEdit);
            setCurrentView('editor');
          }}
        />
      )}

      {/* Victory Modal Overlay */}
      {victoryData?.show && (
        <VictoryModal
          map={activeMap}
          clearTimeMs={victoryData.clearTimeMs}
          deaths={victoryData.deaths}
          isVerificationMode={isVerificationMode}
          onReplay={() => {
            setVictoryData(null);
          }}
          onPlayAnother={() => {
            setVictoryData(null);
            handlePlayRandomMap(activeMap.id);
          }}
          onBackToMenu={() => {
            setVictoryData(null);
            window.location.hash = '';
            setCurrentView('explore');
          }}
          onContinueToPublish={() => {
            setVictoryData(null);
            setCurrentView('editor');
          }}
        />
      )}

      {/* Required Addon Intercept Modal */}
      {requiredAddonMap && (
        <AddonRequirementModal
          map={requiredAddonMap}
          onProceed={() => {
            const target = requiredAddonMap;
            setRequiredAddonMap(null);
            startPlaying(target);
          }}
          onClose={() => setRequiredAddonMap(null)}
        />
      )}
    </div>
  );
}
