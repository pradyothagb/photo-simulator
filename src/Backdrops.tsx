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
import { FiCheck, FiLayers, FiSun, FiSunset, FiX } from "react-icons/fi";
import { TbBuildingSkyscraper, TbBulb } from "react-icons/tb";
import type { IconType } from "react-icons";
import type { LightScene } from "./lighting";
import cityImg from "./assets/city-skyline.svg";

type BackdropGroup = "day" | "evening" | "city" | "indoor";

function groupOf(sc: LightScene): BackdropGroup {
  if (sc.palette.city) return "city";
  if (sc.palette.indoor) return "indoor";
  return sc.ev <= 11 ? "evening" : "day";
}

const GROUP_ORDER: BackdropGroup[] = ["day", "evening", "city", "indoor"];
const GROUP_ICON: Record<BackdropGroup, IconType> = {
  day: FiSun,
  evening: FiSunset,
  city: TbBuildingSkyscraper,
  indoor: TbBulb,
};

/** Small illustrated preview of a backdrop, drawn from its palette. */
export function SceneThumb({ scene }: { scene: LightScene }) {
  const P = scene.palette;
  const id = useId().replace(/:/g, "");
  const W = 150;
  const H = 100;
  const horizon = 60;
  const night = scene.ev <= 7;
  const golden = !night && scene.ev <= 11;
  const overcast = scene.id === "overcast";
  const snowy = scene.id === "winter";

  if (P.city) {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width={W} height={H} fill="#fff" />
        <image href={cityImg} x={-10} y={-8} width={W + 20} height={H + 15} preserveAspectRatio="xMidYMax slice" />
      </svg>
    );
  }

  const bulbs = Array.from({ length: 9 }, (_, i) => {
    const x = 6 + i * 17.25;
    return { x, y: (P.indoor ? 18 : horizon - 30) + 4 * Math.sin((i / 8) * Math.PI) };
  });
  const wire = bulbs.map((b, i) => `${i ? "L" : "M"}${b.x.toFixed(1)} ${(b.y - 3).toFixed(1)}`).join(" ");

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
        <radialGradient id={`sun${id}`}>
          <stop offset="0%" stopColor={golden ? "#fff1c9" : "#fffbe8"} />
          <stop offset="35%" stopColor={golden ? "#ffc979" : "#fff4c2"} stopOpacity="0.9" />
          <stop offset="100%" stopColor={golden ? "#ffb35c" : "#fff4c2"} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`glow${id}`}>
          <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={W} height={horizon + 1} fill={`url(#s${id})`} />

      {P.indoor ? (
        <>
          {/* drapes with folds */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const x = i * 27 - 6;
            return (
              <g key={i}>
                <path
                  d={`M${x} 0 L${x + 18} 0 L${x + 20} ${horizon} Q${x + 9} ${horizon - 4} ${x - 2} ${horizon} Z`}
                  fill={P.trees[i % 3]}
                />
                <path d={`M${x + 6} 2 L${x + 6} ${horizon - 2} M${x + 12} 2 L${x + 13} ${horizon - 2}`} stroke="#000" strokeOpacity={0.18} strokeWidth={1.2} />
              </g>
            );
          })}
          {scene.id === "disco" &&
            [20, 75, 130].map((x, i) => (
              <path key={x} d={`M${x} 0 L${x - 22} ${H} L${x + 22} ${H} Z`} fill={P.lights[i % P.lights.length]} opacity={0.16} />
            ))}
        </>
      ) : (
        <>
          {/* sun / moon / clouds */}
          {!night && !overcast && (
            <circle cx={golden ? 108 : 122} cy={golden ? horizon - 10 : 18} r={golden ? 22 : 16} fill={`url(#sun${id})`} />
          )}
          {night && (
            <>
              <circle cx={122} cy={16} r={7} fill="#f4f1de" opacity={scene.id === "blue" ? 0.6 : 0.95} />
              <circle cx={125} cy={14} r={6} fill={P.skyTop} />
              {[
                [20, 10], [44, 22], [70, 8], [92, 18], [140, 30], [8, 30],
              ].map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r={0.9} fill="#fff" opacity={scene.id === "blue" ? 0.35 : 0.85} />
              ))}
            </>
          )}
          {overcast &&
            [
              [30, 16, 22], [80, 12, 26], [128, 20, 20],
            ].map(([x, y, r]) => (
              <g key={x} fill="#fff" opacity={0.45}>
                <ellipse cx={x} cy={y} rx={r} ry={r * 0.35} />
                <ellipse cx={x - r * 0.3} cy={y - 3} rx={r * 0.5} ry={r * 0.3} />
              </g>
            ))}

          {/* far and near hills */}
          <path
            d={`M0 ${horizon} L0 ${horizon - 14} Q28 ${horizon - 26} 58 ${horizon - 16} T116 ${horizon - 18} T150 ${horizon - 12} L150 ${horizon} Z`}
            fill={P.hills}
            opacity={0.55}
          />
          <path
            d={`M0 ${horizon} L0 ${horizon - 6} Q40 ${horizon - 16} 80 ${horizon - 8} T150 ${horizon - 7} L150 ${horizon} Z`}
            fill={P.hills}
            opacity={0.85}
          />
        </>
      )}

      <rect y={horizon} width={W} height={H - horizon} fill={`url(#g${id})`} />
      {P.indoor && <rect y={horizon} width={W} height={3} fill="#000" opacity={0.15} />}

      {/* trees with fuller crowns */}
      {!P.indoor &&
        [12, 42, 74, 106, 138].map((x, i) => {
          const s = 1 + (i % 2) * 0.18;
          const c = P.trees[i % 3];
          return (
            <g key={x} transform={`translate(${x} ${horizon + 2}) scale(${s})`}>
              <rect x={-1.6} y={-12} width={3.2} height={12} rx={1} fill={P.trunk} />
              <circle cx={-6} cy={-17} r={8} fill={c} />
              <circle cx={6} cy={-18} r={8.5} fill={c} />
              <circle cx={0} cy={-25} r={9.5} fill={c} />
              <circle cx={-2} cy={-27} r={4} fill="#fff" opacity={0.08} />
            </g>
          );
        })}

      {snowy &&
        Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={(i * 37) % W} cy={(i * 23) % horizon} r={0.9} fill="#fff" opacity={0.9} />
        ))}

      {/* string lights */}
      {P.lightsOpacity >= 0.5 && (
        <g>
          <path d={wire} stroke="#000" strokeOpacity={0.35} strokeWidth={0.6} fill="none" />
          {bulbs.map((b, i) => (
            <g key={i} opacity={P.lightsOpacity}>
              <circle cx={b.x} cy={b.y} r={6} fill={P.lights[i % P.lights.length]} opacity={0.35} />
              <circle cx={b.x} cy={b.y} r={2.2} fill={P.lights[i % P.lights.length]} />
              <circle cx={b.x} cy={b.y} r={1.1} fill={`url(#glow${id})`} />
            </g>
          ))}
        </g>
      )}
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
        <SceneThumb scene={scene} />
        <Flex position="absolute" top="2px" left="2px" p="2px" rounded="sm" bg="blackAlpha.600" color="white">
          <FiLayers size={10} />
        </Flex>
      </Box>
    </Tooltip>
  );
}

function BackdropCard({
  scene,
  name,
  selected,
  onPick,
}: {
  scene: LightScene;
  name: string;
  selected: boolean;
  onPick: () => void;
}) {
  const ringOff = useColorModeValue("gray.200", "whiteAlpha.200");
  return (
    <Box
      as="button"
      role="option"
      aria-selected={selected}
      aria-label={name}
      onClick={onPick}
      position="relative"
      rounded="xl"
      overflow="hidden"
      textAlign="left"
      boxShadow={selected ? "0 0 0 3px var(--chakra-colors-blue-400)" : `0 0 0 1px var(--chakra-colors-${ringOff.replace(".", "-")})`}
      transition="box-shadow 150ms ease, transform 150ms ease"
      _hover={{ transform: "translateY(-2px)", boxShadow: selected ? "0 0 0 3px var(--chakra-colors-blue-400)" : "lg" }}
      _focusVisible={{ outline: "none", boxShadow: "0 0 0 3px var(--chakra-colors-blue-300)" }}
      sx={{ "&:hover .thumb": { transform: "scale(1.05)" } }}
    >
      <Box style={{ aspectRatio: "3 / 2" }} overflow="hidden">
        <Box className="thumb" w="100%" h="100%" transition="transform 300ms ease">
          <SceneThumb scene={scene} />
        </Box>
      </Box>
      {/* name over a soft gradient */}
      <Box
        position="absolute"
        insetX={0}
        bottom={0}
        px={2.5}
        pt={10}
        pb={2}
        bgGradient="linear(to-t, blackAlpha.800, blackAlpha.600 50%, transparent)"
        textShadow="0 1px 2px rgba(0,0,0,0.6)"
        color="white"
      >
        <Text fontSize="sm" fontWeight="semibold" lineHeight="short" noOfLines={1} title={name}>
          {name}
        </Text>
        <Text fontSize="11px" opacity={0.85} fontFamily="mono">
          EV {scene.ev} · {scene.kelvin} K
        </Text>
      </Box>
      {selected && (
        <Flex position="absolute" top={2} right={2} p="4px" rounded="full" bg="blue.400" color="white" shadow="md">
          <FiCheck size={12} />
        </Flex>
      )}
    </Box>
  );
}

/** Grouped grid of built-in backdrops; picking one switches the scene. */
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
  labels: { title: string; hint: string; close: string; groups: Record<BackdropGroup, string> };
}) {
  const border = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.500", "gray.400");
  const bg = useColorModeValue("gray.50", "gray.800");
  const currentScene = scenes.find((s) => s.id === current);
  return (
    <Modal isOpen={isOpen} onClose={onClose} size={{ base: "full", md: "4xl" }} motionPreset="slideInBottom" scrollBehavior="inside">
      <ModalOverlay backdropFilter="blur(2px)" />
      <ModalContent m={{ base: 0, md: "auto" }} rounded={{ base: 0, md: "2xl" }} overflow="hidden" bg={bg}>
        <Flex align="center" gap={3} px={{ base: 4, md: 5 }} py={3} borderBottom="1px" borderColor={border}>
          <Box flex="1" minW={0}>
            <Text fontWeight="bold" fontSize="lg" lineHeight="short">
              {labels.title}
            </Text>
            <Text fontSize="xs" color={muted} noOfLines={2}>
              {labels.hint}
            </Text>
          </Box>
          {currentScene && (
            <Flex
              display={{ base: "none", sm: "flex" }}
              align="center"
              gap={2}
              pl={1}
              pr={3}
              py={1}
              rounded="full"
              border="1px"
              borderColor={border}
            >
              <Box w="28px" h="20px" rounded="md" overflow="hidden" flexShrink={0}>
                <SceneThumb scene={currentScene} />
              </Box>
              <Text fontSize="xs" fontWeight="medium" noOfLines={1} maxW="140px">
                {names[currentScene.id] ?? currentScene.id}
              </Text>
            </Flex>
          )}
          <IconButton aria-label={labels.close} icon={<FiX />} variant="ghost" rounded="full" onClick={onClose} />
        </Flex>
        <ModalBody px={{ base: 3, md: 5 }} py={4}>
          {GROUP_ORDER.map((g) => {
            const items = scenes.filter((s) => groupOf(s) === g);
            if (!items.length) return null;
            const Icon = GROUP_ICON[g];
            return (
              <Box key={g} mb={5} _last={{ mb: 1 }}>
                <Flex align="center" gap={1.5} mb={2.5} color={muted}>
                  <Icon size={13} />
                  <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider">
                    {labels.groups[g]}
                  </Text>
                </Flex>
                <SimpleGrid
                  columns={{ base: 2, sm: 3, md: 4 }}
                  spacing={{ base: 2.5, md: 3.5 }}
                  role="listbox"
                  aria-label={labels.groups[g]}
                >
                  {items.map((sc) => (
                    <BackdropCard
                      key={sc.id}
                      scene={sc}
                      name={names[sc.id] ?? sc.id}
                      selected={sc.id === current}
                      onPick={() => {
                        onPick(sc.id);
                        onClose();
                      }}
                    />
                  ))}
                </SimpleGrid>
              </Box>
            );
          })}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
