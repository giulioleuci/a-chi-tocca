import type { ViewStyle } from "react-native";

/** The widest a column of text and controls reads well, in points. */
export const READABLE_WIDTH = 640;

/**
 * Keeps a screen's content in one readable, centred column on tablets, foldables and landscape phones. Spread it
 * into a scroll view's `contentContainerStyle` (or a screen's content view); grounds, scenes and full-bleed art stay
 * outside it and run edge to edge.
 */
export const readable: ViewStyle = { width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" };
