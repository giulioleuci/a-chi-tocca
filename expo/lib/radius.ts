// Corner radii every control, card and hero picks from (Material 3 shape scale); tailwind.config.ts maps them.
export const radius = { control: 8, card: 12, hero: 28 } as const;

// A corner inside another, inset by `inset`, stays concentric with it.
export function innerRadius(outer: number, inset: number): number {
  return Math.max(0, outer - inset);
}
