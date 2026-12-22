import type { SFSymbol } from "expo-symbols";

export type ToastAction = { label: string; onPress: () => void };

export type ToastOptions = {
  /** One short line, past tense: "Sumatriptan logged". */
  message: string;
  /** SF Symbol before the message. An action's countdown takes its place. */
  symbol?: SFSymbol;
  /** A way back, such as Undo. The toast then shows a countdown and, while VoiceOver is on, waits to be dismissed. */
  action?: ToastAction;
  /** Milliseconds on screen: 4000 by default, 6000 with an action. */
  duration?: number;
};
