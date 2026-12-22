import { useToast } from "@/components/ui/Toast";

import { translate } from "./i18n";
import { restore, snapshot } from "./store";

/**
 * Runs a routine change at once and shows a toast with Undo, which puts the data back as it was.
 * `message` receives what the change returned.
 */
export function useUndoable() {
  const toast = useToast();
  return function undoable<T>(action: () => T, message: (result: T) => string) {
    const previous = snapshot();
    const result = action();
    toast.show({ message: message(result), action: { label: translate("common.undo"), onPress: () => restore(previous) } });
  };
}
