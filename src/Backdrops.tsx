import { useId } from "react";
import {
  Box,
  Flex,
  IconButton,
  Modal,
  ModalBody,
  ModalContent,
  ModalOverlay,
  SimpleGrid,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { FiCheck, FiLayers, FiX } from "react-icons/fi";
import type { LightScene, ScenePalette } from "./lighting";

/** Small drawing of a backdrop: sky, hills, trees (or hall drapes), lights, ground. */
export function SceneThumb({ palette: P }: { palette: ScenePalette }) {
  const id = useId().replace(/:/g, "");
  const W = 150;
  const H = 100;
  const horizon = 58;
  const lightXs = [10, 32, 54, 76, 98, 120, 142];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P.skyTop} />
          <stop offset="100%" stopColor={P.skyBottom} />
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P.groundTop} />
          <stop offset="100%" stopColor={P.groundBottom} />
        </linearGradient>
      </defs>
      <rect width={W} height={horizon + 1} fill={`url(#s${id})`} />
      <rect y={horizon} width={W} height={H - horizon} fill={`url(#g${id})`} />
      {P.city ? (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`f${i}`} x={i * 28 - 6} y={horizon - 30 - ((i * 7) % 12)} width={22} height={30 + ((i * 7) % 12)} fill={P.hills} opacity={0.8} />
          ))}
          {[
            [2, 26, 34],
            [30, 20, 52],
            [52, 24, 30],
            [80, 22, 42],
            [104, 26, 24],
            [128, 22, 38],
          ].map(([x, w, h], i) => (
            <g key={x} stroke={P.trunk} strokeWidth={0.6}>
              {i === 1 && <path d={`M${x + w / 2 - 2} ${horizon - h} L${x + w / 2} ${horizon - h - 14} L${x + w / 2 + 2} ${horizon - h} Z`} fill={P.trees[1]} />}
              <rect x={x} y={horizon - h} width={w} height={h} fill={P.trees[i % 3]} />
              {Array.from({ length: Math.floor((h - 6) / 6) }, (_, r) => (
                <line key={r} x1={x + 4} x2={x + w - 4} y1={horizon - h + 5 + r * 6} y2={horizon - h + 5 + r * 6} stroke={P.leaves[0]} strokeWidth={1.2} strokeDasharray="2 2" />
              ))}
            </g>
          ))}
          {[20, 70, 120].map((x) => (
            <g key={x}>
              <rect x={x - 1} y={horizon - 8} width={2} height={8} fill="#5b4632" />
              <circle cx={x} cy={horizon - 11} r={6} fill="#5f8f50" />
            </g>
          ))}
        </>
      ) : P.indoor ? (
        [0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={i * 27 - 4} y={8} width={14} height={horizon - 8} fill={P.trees[i % 3]} />
        ))
      ) : (
        <>
          <path
            d={`M0 ${horizon} L0 ${horizon - 10} Q30 ${horizon - 22} 60 ${horizon - 12} T120 ${horizon - 14} T150 ${horizon - 9} L150 ${horizon} Z`}
            fill={P.hills}
            opacity={0.8}
          />
          {[14, 44, 74, 104, 134].map((x, i) => (
            <g key={x}>
              <rect x={x - 1.5} y={horizon - 10} width={3} height={10} fill={P.trunk} />
              <ellipse cx={x} cy={horizon - 17} rx={11 + (i % 2) * 3} ry={12} fill={P.trees[i % 3]} />
            </g>
          ))}
        </>
      )}
      {P.lightsOpacity >= 0.5 &&
        lightXs.map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy={P.indoor ? 14 + (i % 2) * 6 : horizon - 30 + (i % 2) * 5}
            r={4.5}
            fill={P.lights[i % P.lights.length]}
            opacity={0.75 * P.lightsOpacity}
          />
        ))}
    </svg>
  );
}

/** Button next to the photo gallery: shows the current backdrop. */
export function BackdropButton({
  scene,
  label,
  onClick,
  size,
}: {
  scene: LightScene;
  label: string;
  onClick: () => void;
  size: string;
}) {
  const border = useColorModeValue("gray.300", "gray.600");
  return (
    <Tooltip label={label}>
      <Box
        as="button"
        aria-label={label}
        onClick={onClick}
        w={size}
        h={size}
        rounded="lg"
        overflow="hidden"
        border="2px solid"
        borderColor={border}
        position="relative"
        cursor="pointer"
        _hover={{ borderColor: "blue.400" }}
        _focusVisible={{ outline: "2px solid", outlineColor: "blue.400" }}
      >
        <SceneThumb palette={scene.palette} />
        <Flex position="absolute" top="2px" left="2px" p="2px" rounded="sm" bg="blackAlpha.600" color="white">
          <FiLayers size={10} />
        </Flex>
      </Box>
    </Tooltip>
  );
}

/** Grid of built-in backdrops; picking one switches the scene. */
export function BackdropGallery({
  isOpen,
  onClose,
  scenes,
  current,
  onPick,
  names,
  labels,
}: {
  isOpen: boolean;
  onClose: () => void;
  scenes: LightScene[];
  current: string;
  onPick: (id: string) => void;
  names: Record<string, string>;
  labels: { title: string; close: string };
}) {
  const border = useColorModeValue("gray.200", "gray.700");
  return (
    <Modal isOpen={isOpen} onClose={onClose} size={{ base: "full", md: "3xl" }} motionPreset="slideInBottom" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent m={{ base: 0, md: "auto" }} rounded={{ base: 0, md: "lg" }}>
        <Flex align="center" justify="space-between" px={3} py={2} borderBottom="1px" borderColor={border}>
          <Box w="40px" />
          <Text fontWeight="semibold">{labels.title}</Text>
          <IconButton aria-label={labels.close} icon={<FiX />} variant="ghost" onClick={onClose} />
        </Flex>
        <ModalBody p={{ base: 2, md: 4 }}>
          <SimpleGrid columns={{ base: 2, sm: 3, md: 4 }} spacing={{ base: 2, md: 3 }} role="listbox" aria-label={labels.title}>
            {scenes.map((sc) => {
              const selected = sc.id === current;
              return (
                <Box
                  key={sc.id}
                  as="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onPick(sc.id);
                    onClose();
                  }}
                  textAlign="left"
                  rounded="md"
                  overflow="hidden"
                  border="2px solid"
                  borderColor={selected ? "blue.400" : "transparent"}
                  _hover={{ borderColor: selected ? "blue.400" : "gray.400" }}
                  _focusVisible={{ outline: "2px solid", outlineColor: "blue.400", outlineOffset: "2px" }}
                >
                  <Box position="relative" style={{ aspectRatio: "3 / 2" }}>
                    <SceneThumb palette={sc.palette} />
                    {selected && (
                      <Flex position="absolute" top="4px" right="4px" p="3px" rounded="full" bg="blue.400" color="white">
                        <FiCheck size={12} />
                      </Flex>
                    )}
                  </Box>
                  <Text fontSize="sm" px={2} py={1.5} noOfLines={1} title={names[sc.id]}>
                    {names[sc.id] ?? sc.id}
                  </Text>
                </Box>
              );
            })}
          </SimpleGrid>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
