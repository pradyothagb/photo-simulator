import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Box,
  Button,
  Flex,
  IconButton,
  Image,
  Modal,
  ModalBody,
  ModalContent,
  ModalOverlay,
  SimpleGrid,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import {
  FiCamera,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiGrid,
  FiImage,
  FiTrash2,
  FiVolume2,
  FiVolumeX,
  FiX,
} from "react-icons/fi";
import { photoFileName, type Photo } from "./photos";

export type PhotoItem = Photo & { url: string };

export type PhotoLabels = {
  photos: string;
  gallery: string;
  takePhoto: string;
  noPhotos: string;
  deletePhoto: string;
  confirmDelete: string;
  deleteAll: string;
  deleteAllTitle: string;
  deleteAllBody: string;
  cancel: string;
  download: string;
  close: string;
  previous: string;
  next: string;
  shutterSound: string;
};

const pop = keyframes`
  0% { transform: scale(0.6); opacity: 0.2; }
  70% { transform: scale(1.08); opacity: 1; }
  100% { transform: scale(1); }
`;

function metaLine(p: Photo) {
  const m = p.meta;
  return [`${m.focalLength} mm`, `f/${m.aperture.toFixed(1)}`, m.shutter, `ISO ${m.iso}`, m.distance]
    .filter(Boolean)
    .join("  ·  ");
}

/** Camera-app style bar: last shot, shutter button, sound toggle. */
export function ShutterBar({
  latest,
  count,
  busy,
  sound,
  onToggleSound,
  onShoot,
  onOpenGallery,
  labels,
  compact = false,
  besideGallery,
}: {
  latest?: PhotoItem;
  count: number;
  busy: boolean;
  sound: boolean;
  onToggleSound: () => void;
  onShoot: () => void;
  onOpenGallery: () => void;
  labels: PhotoLabels;
  compact?: boolean;
  /** Extra button shown right after the gallery button (e.g. backdrops). */
  besideGallery?: (size: string) => ReactNode;
}) {
  const side = compact ? "40px" : "52px";
  const shutterSize = compact ? "52px" : "68px";
  const ring = useColorModeValue("gray.800", "gray.100");
  const thumbBorder = useColorModeValue("gray.300", "gray.600");
  const muted = useColorModeValue("gray.500", "gray.400");
  return (
    <Box
      mt={compact ? 2 : 3}
      px={compact ? 1 : 2}
      display="grid"
      gridTemplateColumns="1fr auto 1fr"
      alignItems="center"
      gap={2}
    >
      <Flex gap={compact ? 1.5 : 2} align="center">
      <Tooltip label={labels.gallery}>
        <Box
          as="button"
          aria-label={`${labels.gallery} (${count})`}
          onClick={onOpenGallery}
          w={side}
          h={side}
          rounded="lg"
          overflow="hidden"
          border="2px solid"
          borderColor={thumbBorder}
          bg="blackAlpha.200"
          position="relative"
          cursor="pointer"
          _hover={{ borderColor: "blue.400" }}
          _focusVisible={{ outline: "2px solid", outlineColor: "blue.400" }}
        >
          {latest ? (
            <Image
              key={latest.id}
              src={latest.url}
              alt=""
              w="100%"
              h="100%"
              objectFit="cover"
              animation={`${pop} 320ms ease-out`}
            />
          ) : (
            <Flex w="100%" h="100%" align="center" justify="center" color={muted}>
              <FiGrid size={20} />
            </Flex>
          )}
          {latest && (
            <Flex
              position="absolute"
              top="2px"
              left="2px"
              p="2px"
              rounded="sm"
              bg="blackAlpha.600"
              color="white"
            >
              <FiGrid size={10} />
            </Flex>
          )}
          {count > 0 && (
            <Text
              position="absolute"
              bottom="1px"
              right="3px"
              fontSize="10px"
              fontWeight="bold"
              color="white"
              textShadow="0 0 3px #000"
            >
              {count}
            </Text>
          )}
        </Box>
      </Tooltip>
      {besideGallery?.(side)}
      </Flex>

      <Box
        as="button"
        aria-label={labels.takePhoto}
        title={labels.takePhoto}
        onClick={onShoot}
        disabled={busy}
        w={shutterSize}
        h={shutterSize}
        rounded="full"
        border={compact ? "3px solid" : "4px solid"}
        borderColor={ring}
        p="4px"
        bg="transparent"
        cursor={busy ? "progress" : "pointer"}
        _focusVisible={{ outline: "3px solid", outlineColor: "blue.400", outlineOffset: "2px" }}
        sx={{
          "& > span": { transition: "transform 90ms ease" },
          "&:active > span": { transform: "scale(0.86)" },
        }}
      >
        <Box as="span" display="block" w="100%" h="100%" rounded="full" bg={ring} />
      </Box>

      <Flex justify="flex-end">
      <Tooltip label={labels.shutterSound}>
        <IconButton
          aria-label={labels.shutterSound}
          aria-pressed={sound}
          icon={sound ? <FiVolume2 /> : <FiVolumeX />}
          variant="ghost"
          size={compact ? "md" : "lg"}
          w={side}
          h={side}
          rounded="full"
          onClick={onToggleSound}
        />
      </Tooltip>
      </Flex>
    </Box>
  );
}

/** "Today", "Yesterday" or a date, in the viewer's language. */
function dayLabel(ts: number, locale: string) {
  const d = new Date(ts);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86400000);
  if (diff >= 0 && diff < 2) {
    try {
      const t = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-diff, "day");
      return t.charAt(0).toLocaleUpperCase(locale) + t.slice(1);
    } catch {
      /* fall through to a date */
    }
  }
  return d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: diff > 300 ? "numeric" : undefined });
}

/** Gallery of captured photos, newest first, grouped by day. */
export function PhotoGallery({
  isOpen,
  onClose,
  photos,
  onOpen,
  onDeleteAll,
  labels,
  locale = "en",
}: {
  isOpen: boolean;
  onClose: () => void;
  photos: PhotoItem[];
  onOpen: (index: number) => void;
  onDeleteAll: () => void;
  labels: PhotoLabels;
  locale?: string;
}) {
  const bg = useColorModeValue("white", "gray.800");
  const muted = useColorModeValue("#5b6b82", "gray.400");
  const border = useColorModeValue("#dce4ef", "whiteAlpha.100");
  const tile = useColorModeValue("#eef3fa", "whiteAlpha.100");
  const accent = useColorModeValue("blue.500", "blue.300");
  const accentSoft = useColorModeValue("blue.50", "rgba(74,143,245,0.14)");
  const [askDeleteAll, setAskDeleteAll] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // newest first, grouped by calendar day
  const groups: { label: string; items: { p: PhotoItem; index: number }[] }[] = [];
  for (let index = photos.length - 1; index >= 0; index--) {
    const p = photos[index];
    const label = dayLabel(p.createdAt, locale);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push({ p, index });
    else groups.push({ label, items: [{ p, index }] });
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size={{ base: "full", md: "5xl" }} motionPreset="slideInBottom" scrollBehavior="inside">
      <ModalOverlay backdropFilter="blur(2px)" />
      <ModalContent m={{ base: 0, md: "auto" }} rounded={{ base: 0, md: "2xl" }} overflow="hidden" bg={bg} maxH={{ md: "85vh" }}>
        <Flex align="center" gap={3} px={{ base: 4, md: 5 }} py={3} borderBottom="1px" borderColor={border}>
          <Flex align="center" justify="center" boxSize={8} rounded="lg" bg="blue.500" color="white" flexShrink={0}>
            <FiImage size={16} />
          </Flex>
          <Text flex="1" minW={0} fontWeight="bold" fontSize="lg" noOfLines={1}>
            {labels.gallery}
          </Text>
          {photos.length > 0 && (
            <Text fontSize="sm" fontWeight="semibold" color={accent} bg={accentSoft} px={2.5} py={0.5} rounded="full">
              {photos.length}
            </Text>
          )}
          {photos.length > 0 && (
            <Tooltip label={labels.deleteAll}>
              <Button
                aria-label={labels.deleteAll}
                size="sm"
                variant="ghost"
                colorScheme="red"
                leftIcon={<FiTrash2 />}
                iconSpacing={{ base: 0, sm: 2 }}
                onClick={() => setAskDeleteAll(true)}
              >
                <Box as="span" display={{ base: "none", sm: "inline" }}>
                  {labels.deleteAll}
                </Box>
              </Button>
            </Tooltip>
          )}
          <IconButton aria-label={labels.close} icon={<FiX />} variant="ghost" rounded="full" onClick={onClose} />
        </Flex>
        <AlertDialog isOpen={askDeleteAll} leastDestructiveRef={cancelRef} onClose={() => setAskDeleteAll(false)} isCentered>
          <AlertDialogOverlay>
            <AlertDialogContent mx={4} rounded="2xl">
              <AlertDialogHeader display="flex" alignItems="center" gap={3} fontSize="lg" pb={2}>
                <Flex align="center" justify="center" boxSize={9} rounded="full" bg="red.50" color="red.500" flexShrink={0} _dark={{ bg: "rgba(245,101,101,0.15)", color: "red.300" }}>
                  <FiTrash2 size={17} />
                </Flex>
                {labels.deleteAllTitle}
              </AlertDialogHeader>
              <AlertDialogBody fontSize="sm" color={muted}>
                {labels.deleteAllBody.replace("{x}", String(photos.length))}
              </AlertDialogBody>
              <AlertDialogFooter gap={2}>
                <Button ref={cancelRef} variant="ghost" onClick={() => setAskDeleteAll(false)}>
                  {labels.cancel}
                </Button>
                <Button
                  colorScheme="red"
                  leftIcon={<FiTrash2 />}
                  onClick={() => {
                    setAskDeleteAll(false);
                    onDeleteAll();
                  }}
                >
                  {labels.deleteAll}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialogOverlay>
        </AlertDialog>
        <ModalBody px={{ base: 3, md: 5 }} py={4}>
          {photos.length === 0 ? (
            <Flex direction="column" align="center" justify="center" gap={3} minH={{ base: "60vh", md: "320px" }} textAlign="center" px={6}>
              <Flex align="center" justify="center" boxSize={16} rounded="full" bg={accentSoft} color={accent}>
                <FiCamera size={28} />
              </Flex>
              <Text fontWeight="semibold">{labels.photos}</Text>
              <Text fontSize="sm" color={muted} maxW="34ch">
                {labels.noPhotos}
              </Text>
            </Flex>
          ) : (
            groups.map((g) => (
              <Box key={g.label} mb={5} _last={{ mb: 1 }}>
                <Flex align="center" gap={2} mb={2.5}>
                  <Text fontSize="sm" fontWeight="bold">
                    {g.label}
                  </Text>
                  <Text fontSize="xs" color={muted}>
                    {g.items.length}
                  </Text>
                </Flex>
                <SimpleGrid columns={{ base: 2, sm: 3, lg: 4 }} spacing={{ base: 2, md: 3 }}>
                  {g.items.map(({ p, index }) => (
                    <Box
                      key={p.id}
                      as="button"
                      onClick={() => onOpen(index)}
                      aria-label={new Date(p.createdAt).toLocaleString(locale)}
                      position="relative"
                      rounded="xl"
                      overflow="hidden"
                      bg={tile}
                      border="1px solid"
                      borderColor={border}
                      textAlign="left"
                      style={{ aspectRatio: "3 / 2" }}
                      transition="transform 140ms ease, box-shadow 140ms ease"
                      _hover={{ transform: "translateY(-2px)", boxShadow: "0 6px 16px rgba(15,23,42,0.18)" }}
                      _focusVisible={{ outline: "2px solid", outlineColor: "blue.400", outlineOffset: "2px" }}
                    >
                      <Image src={p.url} alt="" w="100%" h="100%" objectFit="cover" loading="lazy" />
                      <Flex
                        position="absolute"
                        insetX={0}
                        bottom={0}
                        px={2.5}
                        pt={6}
                        pb={1.5}
                        align="flex-end"
                        justify="space-between"
                        gap={2}
                        color="white"
                        bgGradient="linear(to-t, blackAlpha.700, transparent)"
                        fontSize="11px"
                        fontWeight="semibold"
                        textShadow="0 1px 2px rgba(0,0,0,0.6)"
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        <Text noOfLines={1}>
                          {p.meta.focalLength} mm · f/{p.meta.aperture.toFixed(1)} · {p.meta.shutter}
                        </Text>
                        <Text flexShrink={0} opacity={0.85} display={{ base: "none", sm: "block" }}>
                          {new Date(p.createdAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
                        </Text>
                      </Flex>
                    </Box>
                  ))}
                </SimpleGrid>
              </Box>
            ))
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

/** Full-screen photo viewer with prev/next, swipe, download and delete. */
export function PhotoViewer({
  photos,
  index,
  onIndex,
  onClose,
  onDelete,
  labels,
  locale,
}: {
  photos: PhotoItem[];
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
  labels: PhotoLabels;
  locale: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const swipeRef = useRef<number | null>(null);
  const open = index !== null && photos.length > 0;
  const i = open ? Math.min(index!, photos.length - 1) : 0;
  const photo = open ? photos[i] : undefined;

  useEffect(() => setConfirming(false), [index]);

  const go = (d: number) => {
    const n = i + d;
    if (n >= 0 && n < photos.length) onIndex(n);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Modal isOpen={open} onClose={onClose} size="full" motionPreset="scale">
      <ModalOverlay bg="blackAlpha.900" />
      <ModalContent bg="#05080f" color="white" m={0} rounded={0}>
        {photo && (
          <Flex direction="column" h="100dvh">
            <Flex align="center" justify="space-between" px={3} py={2} gap={2}>
              <IconButton aria-label={labels.close} icon={<FiX />} variant="ghost" color="white" _hover={{ bg: "whiteAlpha.200" }} onClick={onClose} />
              <Box textAlign="center" minW={0}>
                <Text fontSize="sm" fontWeight="semibold" noOfLines={1}>
                  {new Date(photo.createdAt).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}
                </Text>
                <Text fontSize="xs" color="whiteAlpha.700">
                  {i + 1} / {photos.length}
                </Text>
              </Box>
              <Box w="40px" />
            </Flex>

            <Flex
              flex="1"
              minH={0}
              align="center"
              justify="center"
              position="relative"
              px={{ base: 0, md: 16 }}
              style={{ touchAction: "pan-y" }}
              onPointerDown={(e) => (swipeRef.current = e.clientX)}
              onPointerUp={(e) => {
                const start = swipeRef.current;
                swipeRef.current = null;
                if (start === null) return;
                const dx = e.clientX - start;
                if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              }}
            >
              <Image
                key={photo.id}
                src={photo.url}
                alt={metaLine(photo)}
                maxW="100%"
                maxH="100%"
                objectFit="contain"
                draggable={false}
                userSelect="none"
              />
              {i > 0 && (
                <IconButton
                  aria-label={labels.previous}
                  icon={<FiChevronLeft size={28} />}
                  position="absolute"
                  left={2}
                  rounded="full"
                  size="lg"
                  bg="blackAlpha.600"
                  color="white"
                  _hover={{ bg: "blackAlpha.800" }}
                  onClick={() => go(-1)}
                />
              )}
              {i < photos.length - 1 && (
                <IconButton
                  aria-label={labels.next}
                  icon={<FiChevronRight size={28} />}
                  position="absolute"
                  right={2}
                  rounded="full"
                  size="lg"
                  bg="blackAlpha.600"
                  color="white"
                  _hover={{ bg: "blackAlpha.800" }}
                  onClick={() => go(1)}
                />
              )}
            </Flex>

            <Box px={4} pt={3} pb={4} textAlign="center">
              <Flex justify="center" gap={1.5} wrap="wrap">
                {[`${photo.meta.focalLength} mm`, `f/${photo.meta.aperture.toFixed(1)}`, photo.meta.shutter, `ISO ${photo.meta.iso}`, photo.meta.distance]
                  .filter(Boolean)
                  .map((v) => (
                    <Text
                      key={v}
                      fontSize="xs"
                      fontWeight="semibold"
                      px={2.5}
                      py={1}
                      rounded="full"
                      bg="whiteAlpha.150"
                      border="1px solid"
                      borderColor="whiteAlpha.200"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {v}
                    </Text>
                  ))}
              </Flex>
              {photo.meta.gear && (
                <Text fontSize="xs" color="whiteAlpha.700" mt={2}>
                  {photo.meta.gear}
                </Text>
              )}
              {photos.length > 1 && (
                <Flex gap={1.5} mt={3} overflowX="auto" justify={{ base: "flex-start", md: "center" }} pb={1} sx={{ scrollbarWidth: "none" }}>
                  {photos.map((p, j) => (
                    <Box
                      key={p.id}
                      as="button"
                      aria-label={`${j + 1} / ${photos.length}`}
                      aria-current={j === i}
                      onClick={() => onIndex(j)}
                      flexShrink={0}
                      w="52px"
                      h="36px"
                      rounded="md"
                      overflow="hidden"
                      border="2px solid"
                      borderColor={j === i ? "blue.400" : "transparent"}
                      opacity={j === i ? 1 : 0.55}
                      transition="opacity 120ms ease"
                      _hover={{ opacity: 1 }}
                      ref={j === i ? (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest", inline: "center" }) : undefined}
                    >
                      <Image src={p.url} alt="" w="100%" h="100%" objectFit="cover" draggable={false} />
                    </Box>
                  ))}
                </Flex>
              )}
              <Flex justify="center" gap={3} mt={3} wrap="wrap">
                <Button
                  as="a"
                  href={photo.url}
                  download={photoFileName(photo)}
                  leftIcon={<FiDownload />}
                  size="sm"
                  variant="outline"
                  color="white"
                  borderColor="whiteAlpha.500"
                  _hover={{ bg: "whiteAlpha.200" }}
                >
                  {labels.download}
                </Button>
                <Button
                  leftIcon={<FiTrash2 />}
                  size="sm"
                  variant={confirming ? "solid" : "outline"}
                  colorScheme="red"
                  color={confirming ? "white" : "red.300"}
                  borderColor="red.300"
                  onClick={() => {
                    if (!confirming) return setConfirming(true);
                    setConfirming(false);
                    onDelete(photo.id);
                  }}
                >
                  {confirming ? labels.confirmDelete : labels.deletePhoto}
                </Button>
              </Flex>
            </Box>
          </Flex>
        )}
      </ModalContent>
    </Modal>
  );
}
