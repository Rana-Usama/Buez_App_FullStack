import { createContext, RefObject, useCallback, useContext, useRef } from "react";
import type LottieView from "lottie-react-native";
import { DrawerProgressContext } from "@react-navigation/drawer";
import {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
} from "react-native-reanimated";

export const DrawerPanelContext = createContext(false);

const SETTLED_EPSILON = 0.001;

const PHASE_NONE = -1;
const PHASE_CLOSED = 0;
const PHASE_MOVING = 1;
const PHASE_OPEN = 2;


export function useDrawerAwareLottie(
  lottieRef: RefObject<LottieView>,
  enabled: boolean,
): { autoPlay: boolean } {
  const drawerProgress = useContext(DrawerProgressContext);
  const inDrawerPanel = useContext(DrawerPanelContext);
  const fallbackProgress = useSharedValue(0);
  const progress = drawerProgress ?? fallbackProgress;
  const isDrawerAware = drawerProgress != null;

  // The panel mounts while the drawer is closed, so it starts paused.
  const autoPlay = enabled && !(isDrawerAware && inDrawerPanel);
  const isPlayingRef = useRef(autoPlay);
  const hasStartedRef = useRef(autoPlay);

  const applyPhase = useCallback(
    (phase: number) => {
      if (!enabled) return;
      const shouldPlay = inDrawerPanel
        ? phase === PHASE_OPEN
        : phase === PHASE_CLOSED;
      if (shouldPlay === isPlayingRef.current) return;

      const lottie = lottieRef.current;
      if (!lottie) return;
      isPlayingRef.current = shouldPlay;

      if (!shouldPlay) {
        lottie.pause();
      } else if (hasStartedRef.current) {
        lottie.resume();
      } else {
        hasStartedRef.current = true;
        lottie.play();
      }
    },
    [enabled, inDrawerPanel, lottieRef],
  );

  useAnimatedReaction(
    () => {
      if (!isDrawerAware) return PHASE_NONE;
      const value = progress.value;
      if (value <= SETTLED_EPSILON) return PHASE_CLOSED;
      if (value >= 1 - SETTLED_EPSILON) return PHASE_OPEN;
      return PHASE_MOVING;
    },
    (phase, previous) => {
      if (phase === PHASE_NONE || phase === previous) return;
      runOnJS(applyPhase)(phase);
    },
    [isDrawerAware, applyPhase],
  );

  return { autoPlay };
}
