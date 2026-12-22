import { getMaterialColors, type MaterialColors } from "@expo/ui/jetpack-compose";
import { useMemo } from "react";

import { accents, useAccent, useAppColorScheme } from "./theme";

export function useMaterial(): MaterialColors | null {
  const seed = accents[useAccent()].seed;
  const scheme = useAppColorScheme();
  return useMemo(() => getMaterialColors({ seedColor: seed, scheme }), [seed, scheme]);
}
