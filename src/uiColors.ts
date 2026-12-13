import { useColorModeValue } from "@chakra-ui/react";

/** Shared card colours. */
export function useCardColors() {
  return {
    bg: useColorModeValue("white", "gray.800"),
    border: useColorModeValue("#dce4ef", "whiteAlpha.100"),
    soft: useColorModeValue("#f5f9ff", "whiteAlpha.50"),
    muted: useColorModeValue("#5b6b82", "gray.400"),
    accent: useColorModeValue("blue.500", "blue.300"),
    accentSoft: useColorModeValue("blue.50", "rgba(74,143,245,0.14)"),
    accentBorder: useColorModeValue("blue.200", "rgba(74,143,245,0.45)"),
  };
}
