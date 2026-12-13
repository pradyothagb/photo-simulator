import type { ReactNode } from "react";
import { Box, Flex, Icon, Text, useColorModeValue, type BoxProps } from "@chakra-ui/react";
import type { IconType } from "react-icons";
import { useCardColors } from "./uiColors";

/** Blue rounded-square badge holding an icon. */
export function IconBadge({ icon, size = 8 }: { icon: IconType; size?: number }) {
  return (
    <Flex align="center" justify="center" boxSize={size} rounded="lg" bg="blue.500" color="white" flexShrink={0}>
      <Icon as={icon} boxSize={size / 2} />
    </Flex>
  );
}

/** A card section with an optional icon badge, title, subtitle and header action. */
export function Panel({
  title,
  subtitle,
  icon,
  action,
  children,
  ...rest
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: IconType;
  action?: ReactNode;
  children: ReactNode;
} & BoxProps) {
  const c = useCardColors();
  return (
    <Box
      bg={c.bg}
      border="1px solid"
      borderColor={c.border}
      rounded="2xl"
      boxShadow="0 1px 2px rgba(15,23,42,0.04)"
      p={{ base: 4, md: 5 }}
      {...rest}
    >
      {(title || action) && (
        <Flex align="center" justify="space-between" columnGap={3} rowGap={2} wrap="wrap" mb={4} minH="32px">
          <Flex align="center" gap={3} minW={0}>
            {icon && <IconBadge icon={icon} />}
            <Box minW={0}>
              <Text as="h2" fontSize={{ base: "md", md: "lg" }} fontWeight="bold" letterSpacing="-0.01em" lineHeight="short">
                {title}
              </Text>
              {subtitle && (
                <Text fontSize="sm" color={c.muted} lineHeight="short" mt={0.5}>
                  {subtitle}
                </Text>
              )}
            </Box>
          </Flex>
          {action}
        </Flex>
      )}
      {children}
    </Box>
  );
}

/** A labelled control: label (with icon) on the left, live value on the right, control below. */
export function Field({
  label,
  icon,
  value,
  children,
  hint,
  boxed,
  ...rest
}: {
  label: ReactNode;
  icon?: IconType;
  value?: ReactNode;
  hint?: ReactNode;
  boxed?: boolean;
  children: ReactNode;
} & BoxProps) {
  const c = useCardColors();
  const box = boxed ? { border: "1px solid", borderColor: c.border, rounded: "xl", px: 4, pt: 3.5, pb: 3 } : {};
  return (
    <Box {...box} {...rest}>
      <Flex align="center" justify="space-between" gap={2} mb={boxed ? 3 : 2}>
        <Flex align="center" gap={2} minW={0}>
          {icon && <Icon as={icon} boxSize={4} color={c.accent} flexShrink={0} />}
          <Text fontSize="sm" fontWeight="semibold" noOfLines={1}>
            {label}
          </Text>
        </Flex>
        {value !== undefined && (
          <Text
            fontSize="sm"
            fontWeight="semibold"
            color={c.accent}
            px={2.5}
            py={0.5}
            rounded="md"
            bg={c.accentSoft}
            whiteSpace="nowrap"
            sx={{ fontVariantNumeric: "tabular-nums" }}
          >
            {value}
          </Text>
        )}
      </Flex>
      {children}
      {hint && <Box mt={2}>{hint}</Box>}
    </Box>
  );
}

/** Small uppercase sub-heading inside a panel. */
export function SubHeading({ children }: { children: ReactNode }) {
  const muted = useColorModeValue("gray.500", "gray.400");
  return (
    <Text fontSize="11px" fontWeight="semibold" color={muted} textTransform="uppercase" letterSpacing="wider" mb={3}>
      {children}
    </Text>
  );
}

/** Compact segmented control (radio group styled as joined pills). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = "sm",
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  size?: "xs" | "sm";
}) {
  const track = useColorModeValue("#eef3fa", "whiteAlpha.100");
  const muted = useColorModeValue("#5b6b82", "gray.300");
  return (
    <Flex role="radiogroup" aria-label={label} bg={track} p="3px" rounded="lg" gap="2px" display="inline-flex">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Box
            key={o.value}
            as="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            px={size === "xs" ? 2 : 3}
            py={size === "xs" ? 0.5 : 1}
            fontSize={size === "xs" ? "xs" : "sm"}
            fontWeight={on ? "semibold" : "medium"}
            rounded="md"
            bg={on ? "blue.500" : "transparent"}
            color={on ? "white" : muted}
            boxShadow={on ? "0 1px 3px rgba(29,110,245,0.35)" : undefined}
            transition="background 120ms ease"
            whiteSpace="nowrap"
            _focusVisible={{ outline: "2px solid", outlineColor: "blue.400" }}
          >
            {o.label}
          </Box>
        );
      })}
    </Flex>
  );
}
