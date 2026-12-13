import type { ReactNode } from "react";
import { Box, Flex, Icon, Text, useColorModeValue, type BoxProps } from "@chakra-ui/react";
import type { IconType } from "react-icons";

/** A card section with an optional icon, title and header action. */
export function Panel({
  title,
  icon,
  action,
  children,
  ...rest
}: {
  title?: ReactNode;
  icon?: IconType;
  action?: ReactNode;
  children: ReactNode;
} & BoxProps) {
  const bg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("blackAlpha.100", "whiteAlpha.100");
  const muted = useColorModeValue("gray.500", "gray.400");
  return (
    <Box
      bg={bg}
      border="1px solid"
      borderColor={border}
      rounded="2xl"
      boxShadow="0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)"
      p={{ base: 4, md: 5 }}
      {...rest}
    >
      {(title || action) && (
        <Flex align="center" justify="space-between" columnGap={3} rowGap={2} wrap="wrap" mb={4} minH="24px">
          <Flex align="center" gap={2} color={muted} minW={0}>
            {icon && <Icon as={icon} boxSize={4} flexShrink={0} />}
            <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" noOfLines={1}>
              {title}
            </Text>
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
  ...rest
}: {
  label: ReactNode;
  icon?: IconType;
  value?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
} & BoxProps) {
  const muted = useColorModeValue("gray.500", "gray.400");
  const pillBg = useColorModeValue("gray.100", "whiteAlpha.100");
  return (
    <Box {...rest}>
      <Flex align="center" justify="space-between" gap={2} mb={2}>
        <Flex align="center" gap={1.5} minW={0}>
          {icon && <Icon as={icon} boxSize={4} color={muted} flexShrink={0} />}
          <Text fontSize="sm" fontWeight="medium" noOfLines={1}>
            {label}
          </Text>
        </Flex>
        {value !== undefined && (
          <Text
            fontSize="xs"
            fontWeight="semibold"
            fontFamily="mono"
            px={2}
            py={0.5}
            rounded="md"
            bg={pillBg}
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
  const track = useColorModeValue("gray.100", "whiteAlpha.100");
  const active = useColorModeValue("white", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.300");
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
            bg={on ? active : "transparent"}
            color={on ? undefined : muted}
            boxShadow={on ? "0 1px 2px rgba(0,0,0,0.12)" : undefined}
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
