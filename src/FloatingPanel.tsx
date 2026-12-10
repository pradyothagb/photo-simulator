import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Box, Flex, IconButton, Text, Tooltip, useColorModeValue } from "@chakra-ui/react";
import { FiMaximize2, FiMinimize2, FiMove } from "react-icons/fi";
import { TbPictureInPictureOff } from "react-icons/tb";

// A picture-in-picture style window that floats above the page so the
// camera preview stays visible while the controls are scrolled.
// Drag it by its title bar; it remembers its place and size.

const STORE_KEY = "dof-float-window";
const MARGIN = 8;
const SIZES = { small: 230, large: 400 } as const;
type Size = keyof typeof SIZES;

type Saved = { x: number; y: number; size: Size };

function loadSaved(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
    if (v && typeof v.x === "number" && typeof v.y === "number") return v;
  } catch {
    /* storage unavailable */
  }
  return null;
}

export default function FloatingPanel({
  title,
  onDock,
  children,
  labels,
}: {
  title: string;
  onDock: () => void;
  children: ReactNode;
  labels: { dock: string; bigger: string; smaller: string; move: string };
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<Saved>(() => {
    const saved = loadSaved();
    const size: Size = saved?.size ?? (window.innerWidth < 640 ? "small" : "large");
    const w = Math.min(SIZES[size], window.innerWidth - 2 * MARGIN);
    // default: bottom-right corner (y is pulled up to fit once measured)
    return saved ?? { x: window.innerWidth - w - MARGIN - 8, y: window.innerHeight, size };
  });
  const width = Math.min(
    SIZES[state.size],
    (typeof window !== "undefined" ? window.innerWidth : 1000) - 2 * MARGIN
  );

  // Keep the window on screen (after drags, resizes and window size changes).
  const clampToView = (s: Saved): Saved => {
    const el = boxRef.current;
    const w = el?.offsetWidth ?? width;
    const h = el?.offsetHeight ?? 200;
    return {
      ...s,
      x: Math.max(MARGIN, Math.min(window.innerWidth - w - MARGIN, s.x)),
      y: Math.max(MARGIN, Math.min(window.innerHeight - h - MARGIN, s.y)),
    };
  };

  useLayoutEffect(() => {
    const onResize = () => setState((s) => clampToView(s));
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.size]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable */
    }
  }, [state]);

  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { dx: e.clientX - state.x, dy: e.clientY - state.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    setState((s) => clampToView({ ...s, x: e.clientX - d.dx, y: e.clientY - d.dy }));
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    drag.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const bg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.600");
  const muted = useColorModeValue("gray.500", "gray.400");
  const barBg = useColorModeValue("gray.50", "gray.700");

  return (
    <Box
      ref={boxRef}
      role="dialog"
      aria-label={title}
      position="fixed"
      left={`${state.x}px`}
      top={`${state.y}px`}
      w={`${width}px`}
      zIndex={1200}
      bg={bg}
      border="1px solid"
      borderColor={border}
      rounded="xl"
      shadow="2xl"
      overflow="hidden"
    >
      <Flex
        align="center"
        gap={1}
        px={2}
        py={1}
        bg={barBg}
        cursor="grab"
        userSelect="none"
        style={{ touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        title={labels.move}
      >
        <Box color={muted} flexShrink={0}>
          <FiMove size={12} />
        </Box>
        <Text
          flex="1"
          minW={0}
          fontSize="xs"
          fontWeight="semibold"
          color={muted}
          textTransform="uppercase"
          letterSpacing="wider"
          noOfLines={1}
        >
          {title}
        </Text>
        <Tooltip label={state.size === "large" ? labels.smaller : labels.bigger}>
          <IconButton
            aria-label={state.size === "large" ? labels.smaller : labels.bigger}
            icon={state.size === "large" ? <FiMinimize2 /> : <FiMaximize2 />}
            size="xs"
            variant="ghost"
            onClick={() =>
              setState((s) => {
                const size: Size = s.size === "large" ? "small" : "large";
                // grow/shrink towards the left so the right edge stays put
                const delta = Math.min(SIZES[size], window.innerWidth - 2 * MARGIN) - width;
                return clampToView({ ...s, size, x: s.x - delta });
              })
            }
          />
        </Tooltip>
        <Tooltip label={labels.dock}>
          <IconButton
            aria-label={labels.dock}
            icon={<TbPictureInPictureOff />}
            size="xs"
            variant="ghost"
            onClick={onDock}
          />
        </Tooltip>
      </Flex>
      <Box p={2}>{children}</Box>
    </Box>
  );
}
