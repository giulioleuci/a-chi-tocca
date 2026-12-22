import { Pressable, type PressableProps } from "react-native";

import { cn } from "@/lib/utils";

import { Text } from "./Text";

interface ButtonProps extends PressableProps {
  // Use tinted for secondary actions, not outline.
  variant?: "default" | "tinted" | "ghost";
  children: string;
}

const baseStyles = "min-h-[48px] items-center justify-center rounded-full px-4 py-3";

// Tinted pressed state stops at 18% in dark mode: the label falls under 4.5:1 on a card beyond that.
const variantStyles = {
  default: "min-h-[52px] bg-primary active:bg-primary/90",
  tinted: "bg-primary/15 active:bg-primary/20 dark:active:bg-primary/[0.18]",
  ghost: "active:bg-secondary",
};

const textVariantStyles = {
  default: "text-center font-medium text-primary-foreground",
  tinted: "text-center font-medium text-primary",
  ghost: "text-center font-medium text-primary",
};

export function Button({ variant = "default", children, className, disabled, ...props }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className={cn(baseStyles, variantStyles[variant], disabled && "opacity-40", className)}
      disabled={disabled}
      {...props}
    >
      <Text className={textVariantStyles[variant]}>{children}</Text>
    </Pressable>
  );
}
