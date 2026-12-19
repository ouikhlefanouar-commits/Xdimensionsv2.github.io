import React, { useEffect, useRef } from 'react';
import { chihiroSoundtrack } from '../audio/chihiroAmbientSoundtrack';
import { simulationSoundtrack } from '../audio/simulationAmbientSoundtrack';
import { Language } from '../i18n/translations';

export type MusicScene = 'welcome' | 'simulation' | 'none';

interface AmbientMusicPlayerProps {
  scene: MusicScene;
  lang: Language;
}

// Isolated, UI-free background music component.
// Keeps both YouTube hosts mounted inside the viewport above the solid root
// background (z-[5], 0.01 opacity, non-interactive) so browsers never treat
// them as occluded, and unlocks audio synchronously on the very first gesture.
export const AmbientMusicPlayer: React.FC<AmbientMusicPlayerProps> = ({
  scene,
}) => {
  const welcomeHostRef = useRef<HTMLDivElement | null>(null);
  const simHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<MusicScene>(scene);
  sceneRef.current = scene;

  useEffect(() => {
    chihiroSoundtrack.setHostElement(welcomeHostRef.current);
    simulationSoundtrack.setHostElement(simHostRef.current);

    return () => {
      chihiroSoundtrack.stop();
      simulationSoundtrack.stop();
    };
  }, []);

  useEffect(() => {
    if (scene === 'welcome') {
      simulationSoundtrack.stop();
      chihiroSoundtrack.start();
    } else if (scene === 'simulation') {
      chihiroSoundtrack.stop();
      simulationSoundtrack.start();
    } else {
      chihiroSoundtrack.stop();
      simulationSoundtrack.stop();
    }
  }, [scene]);

  useEffect(() => {
    const unlock = () => {
      const current = sceneRef.current;
      if (current === 'welcome') {
        chihiroSoundtrack.unlockWithGesture();
      } else if (current === 'simulation') {
        simulationSoundtrack.unlockWithGesture();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
    window.addEventListener('click', unlock, { passive: true, capture: true });
    window.addEventListener('touchstart', unlock, { passive: true, capture: true });
    window.addEventListener('keydown', unlock, { passive: true, capture: true });

    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('click', unlock, { capture: true });
      window.removeEventListener('touchstart', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed bottom-0 left-0 w-[200px] h-[112px] opacity-[0.008] pointer-events-none overflow-hidden z-[65]"
    >
      <div
        ref={welcomeHostRef}
        className="absolute inset-0 w-[200px] h-[112px]"
      />
      <div
        ref={simHostRef}
        className="absolute inset-0 w-[200px] h-[112px]"
      />
    </div>
  );
};
