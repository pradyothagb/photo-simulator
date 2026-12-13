import { useState, useMemo, useEffect, useRef } from "react";
import {
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  SliderMark,
  Box,
  Flex,
  Text,
  Select,
  Button,
  Stack,
  Wrap,
  WrapItem,
  SimpleGrid,
  Badge,
  IconButton,
  useColorMode,
  useColorModeValue,
  useBreakpointValue,
  Tooltip,
  Checkbox,
  Image,
  Input,
  Switch,
  Icon,
  Link,
} from "@chakra-ui/react";
import {
  TbRuler,
  TbAperture,
  TbZoomIn,
  TbUser,
  TbArrowsVertical,
  TbPictureInPictureOn,
  TbPictureInPictureOff,
  TbFocus2,
  TbFocusCentered,
  TbSquare,
  TbBolt,
  TbArrowsHorizontal,
  TbMountain,
  TbTarget,
  TbAdjustmentsHorizontal,
  TbCircleHalf2,
} from "react-icons/tb";
import { FiCamera, FiSun, FiMoon, FiGithub } from "react-icons/fi";
import { toImperial, toMetric } from "./utils/units";
import { buildNativeSelectStyles } from "./selectStyles";
import { BRANDS, CAMERAS, lensesForCamera, maxApertureAt, logProfilesFor } from "./gear";
import { DICT, LANGUAGES, fill, loadLang, saveLang, type Lang } from "./i18n";

import PhotographyGraphic, { SUBJECTS } from "./PhotographyGraphic";
import MonitorView from "./MonitorView";
import Joystick from "./Joystick";
import FloatingPanel from "./FloatingPanel";
import Logo from "./Logo";
import { Field, Panel, Segmented } from "./ui";
import { useCardColors } from "./uiColors";
import { BackdropButton, BackdropGallery } from "./Backdrops";
import {
  captureSvg,
  deletePhoto,
  loadPhotos,
  newPhotoId,
  playShutterSound,
  savePhoto,
  type Photo,
} from "./photos";
import {
  PhotoViewer,
  PhotoGallery,
  ShutterBar,
  type PhotoItem,
  type PhotoLabels,
} from "./Photos";
import {
  SCENES,
  SHUTTER_SPEEDS,
  ISOS,
  WB_MODES,
  type WbMode,
  formatShutter,
  cameraEV,
  correctShutter,
  whiteBalanceKelvin,
  colorCast,
  ND_FILTERS,
  CPL_LOSS,
} from "./lighting";

import Telephoto from "./assets/100-400.png";
import Fisheye from "./assets/fishey.png";

const CIRCLES_OF_CONFUSION: Record<
  string,
  {
    coc: number;
    sensorHeight: number;
    cropFactor: number;
  }
> = {
  Webcam: {
    coc: 0.002,
    sensorHeight: 3.6,
    cropFactor: 9.6 
  },
  Smartphone: {
    coc: 0.002,
    sensorHeight: 7.3,
    cropFactor: 6.1
  },
  "35mm (full frame)": {
    coc: 0.029,
    sensorHeight: 24,
    cropFactor: 1.0
  },
  "APS-C": {
    coc: 0.019,
    sensorHeight: 15.6,
    cropFactor: 1.52
  },
  "APS-C (Canon)": {
    coc: 0.018,
    sensorHeight: 14.9,
    cropFactor: 1.6
  },
  "1-inch": { coc: 0.011, sensorHeight: 8.8, cropFactor: 2.7 },
  "1/1.1-inch": { coc: 0.0097, sensorHeight: 10.2, cropFactor: 3.0 },
  "1/1.3-inch": { coc: 0.008, sensorHeight: 7.2, cropFactor: 3.6 },
  "1/1.5-inch": { coc: 0.0073, sensorHeight: 6.4, cropFactor: 4.0 },
  "1/2-inch": { coc: 0.0054, sensorHeight: 4.8, cropFactor: 5.4 },
  "Micro Four Thirds": {
    coc: 0.015,
    sensorHeight: 13,
    cropFactor: 2.0
  },
  "6x6 (Medium Format)": {
    coc: 0.02,
    sensorHeight: 60,
    cropFactor: 0.55
  },
  "6x7 (Medium Format)": {
    coc: 0.025,
    sensorHeight: 70,
    cropFactor: 0.47
  },
};

const COMMON_SETUPS: {
  name: string;
  focalLength: number;
  aperture: number;
  idealDistance: number;
  sensor: string;
}[] = [
  {
    name: "Webcam",
    focalLength: 3.6,
    aperture: 2.8,
    idealDistance: 36,
    sensor: "Webcam",
  },
  {
    name: "Smartphone",
    focalLength: 4.3,
    aperture: 2.0,
    idealDistance: 36,
    sensor: "Smartphone",
  },
  {
    name: "APS-C - 35mm",
    focalLength: 35,
    aperture: 1.8,
    idealDistance: 72,
    sensor: "APS-C",
  },
  {
    name: "FF - 28mm",
    focalLength: 28,
    aperture: 1.4,
    idealDistance: 48,
    sensor: "35mm (full frame)",
  },
  {
    name: "FF - 35mm",
    focalLength: 35,
    aperture: 1.4,
    idealDistance: 60,
    sensor: "35mm (full frame)",
  },
  {
    name: "FF - 50mm",
    focalLength: 50,
    aperture: 1.8,
    idealDistance: 72,
    sensor: "35mm (full frame)",
  },
  {
    name: "FF - 70mm",
    focalLength: 70,
    aperture: 2.8,
    idealDistance: 96,
    sensor: "35mm (full frame)",
  },
  {
    name: "6x6 - 80mm",
    focalLength: 80,
    aperture: 2.8,
    idealDistance: 90,
    sensor: "6x6 (Medium Format)",
  },
  {
    name: "6x7 - 80mm",
    focalLength: 80,
    aperture: 2.8,
    idealDistance: 80,
    sensor: "6x7 (Medium Format)",
  },
];

const SYSTEMS = ["Metric", "Imperial"] as const;

const SOUND_KEY = "dof-shutter-sound";
const FLOAT_KEY = "dof-float-preview";
function loadSoundPref() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

// Camera (lens) height above the ground, in inches.
const CAMERA_HEIGHT_MIN = 6;
const CAMERA_HEIGHT_MAX = 120;
const CAMERA_HEIGHT_DEFAULT = 60;
// Sideways camera position (truck), in inches; + = to the right.
const CAMERA_OFFSET_MAX = 120;
// Joystick speed at full deflection, in frame-heights (at the subject) per
// second, so the subject crosses the frame at the same pace for any lens.
const JOYSTICK_FRAMES_PER_SEC = 0.6;

// Drop slider tick labels that would sit closer than minGap (a fraction of
// the track) to the previous one, so the numbers never run together.
function thinMarks<T>(
  marks: T[],
  pos: (m: T) => number,
  min: number,
  max: number,
  minGap: number
): T[] {
  const out: T[] = [];
  let last = -Infinity;
  for (const m of marks) {
    const f = (pos(m) - min) / (max - min);
    if (f < -0.001 || f > 1.001) continue;
    if (f - last >= minGap) {
      out.push(m);
      last = f;
    }
  }
  return out;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function App() {
  const [distanceToSubjectInInches, setDistanceToSubjectInInches] =
    useState(72);
  const [cameraHeightInInches, setCameraHeightInInches] = useState(
    CAMERA_HEIGHT_DEFAULT
  );
  const [cameraOffsetInches, setCameraOffsetInches] = useState(0);

  // ── Photos taken with the shutter button
  const monitorSvgRef = useRef<SVGSVGElement>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [backdropsOpen, setBackdropsOpen] = useState(false);
  // Floating (picture-in-picture) preview: on by default so the preview is
  // always in view; docking is remembered between visits.
  const [floating, setFloatingState] = useState(() => {
    try {
      return localStorage.getItem(FLOAT_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const setFloating = (on: boolean) => {
    setFloatingState(on);
    try {
      localStorage.setItem(FLOAT_KEY, on ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  };
  const [flashKey, setFlashKey] = useState(0);
  const [shooting, setShooting] = useState(false);
  const [shutterSound, setShutterSound] = useState(loadSoundPref);
  useEffect(() => {
    let alive = true;
    const urls: string[] = [];
    loadPhotos().then((list) => {
      if (!alive) return;
      const items = list.map((p) => {
        const url = URL.createObjectURL(p.blob);
        urls.push(url);
        return { ...p, url };
      });
      // keep any shots taken while the store was loading
      setPhotos((prev) => [...items, ...prev.filter((x) => !items.some((i) => i.id === x.id))]);
    });
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);
  // Move the camera by (dx right, dy up) inches, within its limits.
  const moveCamera = (dx: number, dy: number) => {
    if (dx)
      setCameraOffsetInches((v) =>
        clamp(v + dx, -CAMERA_OFFSET_MAX, CAMERA_OFFSET_MAX)
      );
    if (dy)
      setCameraHeightInInches((v) =>
        clamp(v + dy, CAMERA_HEIGHT_MIN, CAMERA_HEIGHT_MAX)
      );
  };
  const [focalLengthInMillimeters, setFocalLengthInMillimeters] = useState(50);
  const [aperture, setAperture] = useState(1.8);
  const [subject, setSubject] = useState("Human");
  const [system, setSystem] = useState<(typeof SYSTEMS)[number]>("Metric");
  const [sensor, setSensor] = useState("35mm (full frame)");
  const [customSensorWidth, setCustomSensorWidth] = useState(36);
const [customSensorHeight, setCustomSensorHeight] = useState(24);

  const { colorMode, toggleColorMode } = useColorMode();
  const narrow = useBreakpointValue({ base: true, md: false }) ?? false;
  const [lang, setLangState] = useState<Lang>(loadLang);
  const t = DICT[lang];
  const setLang = (l: Lang) => {
    setLangState(l);
    saveLang(l);
    document.documentElement.lang = l;
  };
  const sensorName = (k: string) => t.sensors[k] ?? k;

  const [cameraId, setCameraId] = useState("");
  const [lensId, setLensId] = useState("");
  const camera = CAMERAS.find((c) => c.id === cameraId);
  const cameraLenses = lensesForCamera(camera);
  const lens = cameraLenses.find((l) => l.id === lensId);
  const isPrime = !!lens && lens.minFocal === lens.maxFocal;
  const focalMin = lens && !isPrime ? lens.minFocal : 3;
  const focalMax = lens && !isPrime ? lens.maxFocal : 400;
  const apertureMin = lens ? maxApertureAt(lens, focalLengthInMillimeters) : 0.8;

  const resetGear = () => {
    setCameraId("");
    setLensId("");
  };
  const selectCamera = (id: string) => {
    setCameraId(id);
    setLensId("");
    const cam = CAMERAS.find((c) => c.id === id);
    if (!cam) return;
    setSensor(cam.sensor);
    if (cam.fixedLens) {
      const first = lensesForCamera(cam)[0];
      if (first) applyLens(first);
    }
  };
  const applyLens = (l: (typeof cameraLenses)[number]) => {
    setLensId(l.id);
    if (l.sensor) setSensor(l.sensor);
    const f = clamp(focalLengthInMillimeters, l.minFocal, l.maxFocal);
    setFocalLengthInMillimeters(f);
    if (l.fixedAperture) setAperture(maxApertureAt(l, f));
    else setAperture((a) => Math.max(a, maxApertureAt(l, f)));
  };
  const selectLens = (id: string) => {
    const l = cameraLenses.find((x) => x.id === id);
    if (!l) {
      setLensId("");
      return;
    }
    applyLens(l);
  };
  const focalMarks = (() => {
    const std = [14, 28, 35, 50, 70, 85, 100, 135, 155, 200];
    if (!lens || isPrime) return std;
    const gap = (focalMax - focalMin) / 10;
    const inner = std.filter(
      (v) => v > focalMin + gap && v < focalMax - gap
    );
    return [focalMin, ...inner, focalMax];
  })();
  const changeFocal = (f: number) => {
    setFocalLengthInMillimeters(f);
    if (lens) setAperture((a) => Math.max(a, maxApertureAt(lens, f)));
  };
  const subjectName = (k: string) => t.subjects[k] ?? k;

  const convertUnits = system === "Imperial" ? toImperial : toMetric;

  const distanceToSubjectInMM = distanceToSubjectInInches * 25.4;

  const isCustomSensor = sensor === "Custom";
const customCocCalculated = Math.sqrt(customSensorWidth ** 2 + customSensorHeight ** 2) / 1500;
const circleOfConfusionInMillimeters = isCustomSensor
  ? customCocCalculated
  : CIRCLES_OF_CONFUSION[sensor].coc;
const cropFactor = isCustomSensor
  ? 43.27 / Math.sqrt(customSensorWidth ** 2 + customSensorHeight ** 2)
  : CIRCLES_OF_CONFUSION[sensor].cropFactor;

  const hyperFocalDistanceInMM =
    focalLengthInMillimeters +
    (focalLengthInMillimeters * focalLengthInMillimeters) /
      (aperture * circleOfConfusionInMillimeters);
  const depthOfFieldFarLimitInMM =
    (hyperFocalDistanceInMM * distanceToSubjectInMM) /
    (hyperFocalDistanceInMM -
      (distanceToSubjectInMM - focalLengthInMillimeters));
  const depthOfFieldNearLimitInMM =
    (hyperFocalDistanceInMM * distanceToSubjectInMM) /
    (hyperFocalDistanceInMM +
      (distanceToSubjectInMM - focalLengthInMillimeters));

  const farDistanceInInches = 360;
  const nearFocalPointInInches = clamp(
    depthOfFieldNearLimitInMM / 25.4,
    0,
    farDistanceInInches
  );
  let farFocalPointInInches = clamp(
    depthOfFieldFarLimitInMM / 25.4,
    0,
    farDistanceInInches
  );
  if (farFocalPointInInches < nearFocalPointInInches) {
    farFocalPointInInches = farDistanceInInches;
  }

  const sensorHeight = isCustomSensor
  ? customSensorHeight
  : CIRCLES_OF_CONFUSION[sensor].sensorHeight;
  const verticalFieldOfView =
    (2 * Math.atan(sensorHeight / 2 / focalLengthInMillimeters) * 180) /
    Math.PI;

  // ── Derived photography values
  const hyperFocalDistanceInInches = hyperFocalDistanceInMM / 25.4;
  const isInfinityFar =
    depthOfFieldFarLimitInMM / 25.4 > farDistanceInInches ||
    depthOfFieldFarLimitInMM <= 0;
  const totalDofInches = farFocalPointInInches - nearFocalPointInInches;
  const canSetHyperfocal = hyperFocalDistanceInInches <= farDistanceInInches;

  // 35mm equivalent focal length (only relevant when not on full frame)
  const equivalentFocalLength = Math.round(
    focalLengthInMillimeters * cropFactor
  );

  // Diffraction: airy disk (0.001342 × N mm) should not exceed CoC
  const diffractionLimitFStop =
    circleOfConfusionInMillimeters / 0.001342;
  const hasDiffractionRisk = aperture > diffractionLimitFStop;

  // DoF use-case character based on total depth
  const totalDofFeet = totalDofInches / 12;
  const dofCharacter =
    totalDofFeet < 0.5
      ? { label: t.categories.macro, color: "purple" }
      : totalDofFeet < 3
      ? { label: t.categories.portrait, color: "blue" }
      : totalDofFeet < 10
      ? { label: t.categories.group, color: "teal" }
      : totalDofFeet < 30
      ? { label: t.categories.street, color: "green" }
      : { label: t.categories.landscape, color: "gray" };

  // ── Light & exposure
  const [sceneId, setSceneId] = useState("golden");
  const scene = SCENES.find((x) => x.id === sceneId) ?? SCENES[0];
  const [lightBoost, setLightBoost] = useState(0);
  const [lightK, setLightK] = useState(scene.kelvin);
  const [expMode, setExpMode] = useState<"M" | "A">("M");
  const [shutterM, setShutterM] = useState(1 / 500);
  const [iso, setIso] = useState(100);
  const [wbMode, setWbMode] = useState<WbMode>("auto");
  const [wbManualK, setWbManualK] = useState(5500);
  const [ndId, setNdId] = useState("none");
  const [vndStops, setVndStops] = useState(3);
  const [cplOn, setCplOn] = useState(false);
  const [cplRot, setCplRot] = useState(90);
  const [uvOn, setUvOn] = useState(false);
  const ndFilter = ND_FILTERS.find((n) => n.id === ndId) ?? ND_FILTERS[0];
  const ndStops = ndId === "vnd" ? vndStops : ndFilter.stops;
  const filterStops = ndStops + (cplOn ? CPL_LOSS : 0);
  const cplEffect = cplOn ? Math.pow(Math.sin((cplRot * Math.PI) / 180), 2) : 0;
  const filterTag = [
    ndId === "vnd" ? `VND ${vndStops}` : ndId !== "none" ? ndFilter.label : "",
    cplOn ? "CPL" : "",
    uvOn ? "UV" : "",
  ].filter(Boolean).join(" · ");
  const sceneEV = scene.ev + lightBoost - filterStops;
  const [profileId, setProfileId] = useState("standard");
  const [lutPreview, setLutPreview] = useState(false);
  const logProfiles = logProfilesFor(camera);
  const logProfile = logProfiles.find((p) => p.id === profileId);
  const isLog = !!logProfile;
  const minIso = logProfile ? logProfile.minIso : 100;
  const shutter =
    expMode === "A"
    ? clamp(correctShutter(sceneEV, aperture, iso), 1 / 8000, 30)
    : shutterM;
  const effIso = Math.max(iso, minIso);
  const isoLabel = String(iso);
  const exposureDelta = sceneEV - cameraEV(aperture, shutter, effIso);
  const wbK = whiteBalanceKelvin(wbMode, lightK, wbManualK);
  const cast = colorCast(lightK, wbK);
  const grain = Math.min(
    0.45,
    Math.max(0, Math.log2(effIso / 100)) * 0.045 * Math.sqrt(cropFactor)
  );
  const shakeLimit = Math.round(focalLengthInMillimeters * cropFactor);
  const hasShakeRisk = shutter > 1 / shakeLimit;
  const selectScene = (id: string) => {
    setSceneId(id);
    const sc = SCENES.find((x) => x.id === id);
    if (sc) setLightK(sc.kelvin);
    setLightBoost(0);
  };

  // ── Theme-aware colors 
  const borderColor = useColorModeValue("#dce4ef", "whiteAlpha.200");
  const card = useCardColors();
  const mutedText = useColorModeValue("#5b6b82", "gray.400");
  const graphicTextColor = useColorModeValue("#1A202C", "#F7FAFC");
  const nativeSelectStyles = buildNativeSelectStyles(colorMode);

  const photoLabels: PhotoLabels = {
    photos: t.photos,
    gallery: t.gallery,
    takePhoto: t.takePhoto,
    noPhotos: t.noPhotos,
    deletePhoto: t.deletePhoto,
    confirmDelete: t.confirmDelete,
    deleteAll: t.deleteAll,
    deleteAllTitle: t.deleteAllTitle,
    deleteAllBody: t.deleteAllBody,
    cancel: t.cancel,
    download: t.download,
    close: t.close,
    previous: t.previous,
    next: t.next,
    shutterSound: t.shutterSound,
  };

  const takePhoto = async () => {
    const svg = monitorSvgRef.current;
    if (!svg || shooting) return;
    setShooting(true);
    setFlashKey((k) => k + 1);
    if (shutterSound) playShutterSound();
    try {
      const blob = await captureSvg(svg);
      const photo: Photo = {
        id: newPhotoId(),
        createdAt: Date.now(),
        blob,
        meta: {
          focalLength: Math.round(focalLengthInMillimeters),
          aperture,
          shutter: formatShutter(shutter),
          iso: isoLabel,
          distance: convertUnits(distanceToSubjectInInches, 0),
          gear:
            [camera && `${camera.brand} ${camera.model}`, lens && `${lens.maker} ${lens.name}`]
              .filter(Boolean)
              .join(" · ") || undefined,
        },
      };
      setPhotos((prev) => [...prev, { ...photo, url: URL.createObjectURL(blob) }]);
      await savePhoto(photo);
    } catch (err) {
      console.error("Could not take photo", err);
    } finally {
      setShooting(false);
    }
  };

  const removePhoto = (id: string) => {
    const idx = photos.findIndex((p) => p.id === id);
    if (idx < 0) return;
    URL.revokeObjectURL(photos[idx].url);
    const rest = photos.filter((p) => p.id !== id);
    setPhotos(rest);
    setViewerIndex(rest.length ? Math.min(idx, rest.length - 1) : null);
    void deletePhoto(id);
  };

  const removeAllPhotos = () => {
    for (const p of photos) {
      URL.revokeObjectURL(p.url);
      void deletePhoto(p.id);
    }
    setPhotos([]);
    setViewerIndex(null);
  };

  // narrower track on phones: labels need a larger share of it
  const markGap = narrow ? 0.11 : 0.07;

  const labelStyles = {
    mt: "2",
    ml: "-2.5",
    fontSize: "sm",
  };

  const cameraHeightMarks =
    system === "Imperial"
      ? [24, 48, 72, 96, 120].map((v) => ({ value: v, label: `${v / 12}'` }))
      : [1, 2, 3].map((m) => ({ value: m * 39.3701, label: `${m}m` }));

  const distanceMarks = useMemo(() => {
    if (system === "Imperial") {
      return new Array(Math.floor(farDistanceInInches / 24) + 1)
        .fill(0)
        .map((_v, i) => (i + 1) * 24)
        .map((val) => ({
          value: val,
          label: `${val / 12}'`,
        }));
    } else {
      const farDistanceInMeters = farDistanceInInches * 0.0254;
      const convertMetersToInches = (meters: number) => meters * 39.3701;
      return new Array(Math.floor(farDistanceInMeters) + 1)
        .fill(0)
        .map((_val, val) => ({
          value: convertMetersToInches(val + 1),
          label: `${val + 1}m`,
        }));
    }
  }, [system, farDistanceInInches]);

  // The camera monitor + shutter. Rendered in the page, or inside the
  // floating window when the preview is popped out.
  const renderPreview = (compact: boolean) => (
    <>
            <MonitorView
              focalLength={focalLengthInMillimeters}
              aperture={aperture}
              distanceInInches={distanceToSubjectInInches}
              cameraHeightInInches={cameraHeightInInches}
              cameraOffsetInches={cameraOffsetInches}
              onDragSubject={(dx, dy) => moveCamera(-dx, dy)}
              svgRef={monitorSvgRef}
              flashKey={flashKey}
              sensorHeightMM={sensorHeight}
              cocMM={circleOfConfusionInMillimeters}
              subject={subject as keyof typeof SUBJECTS}
              hudLabel={convertUnits(distanceToSubjectInInches, 0)}
              title={t.monitor}
              compact={compact}
              headerAction={
                <Tooltip label={t.floatPreview}>
                  <IconButton
                    aria-label={t.floatPreview}
                    icon={<TbPictureInPictureOn />}
                    size="sm"
                    variant="ghost"
                    onClick={() => setFloating(true)}
                  />
                </Tooltip>
              }
              caption={scene.palette.indoor ? t.monitorCaptionIndoor : t.monitorCaption}
              palette={scene.palette}
              exposureDelta={exposureDelta}
              cast={cast}
              noise={grain}
              shutterLabel={formatShutter(shutter)}
              isoLabel={isoLabel}
              cpl={cplEffect}
              uv={uvOn}
              filterTag={filterTag}
              logView={isLog && !lutPreview}
              profileTag={isLog ? `${logProfile!.name}${lutPreview ? " + LUT" : ""}` : ""}
            />

            <ShutterBar
              latest={photos[photos.length - 1]}
              count={photos.length}
              busy={shooting}
              sound={shutterSound}
              onToggleSound={() =>
                setShutterSound((on) => {
                  try {
                    localStorage.setItem(SOUND_KEY, on ? "off" : "on");
                  } catch {
                    /* storage unavailable */
                  }
                  return !on;
                })
              }
              onShoot={takePhoto}
              onOpenGallery={() => setGalleryOpen(true)}
              labels={photoLabels}
              compact={compact}
              besideGallery={(size) => (
                <BackdropButton
                  scene={scene}
                  label={t.backdrops}
                  size={size}
                  onClick={() => setBackdropsOpen(true)}
                />
              )}
            />
    </>
  );

  // Shared select styling
  const sel = {
    bg: nativeSelectStyles.bg,
    color: nativeSelectStyles.color,
    borderColor: nativeSelectStyles.borderColor,
    iconColor: nativeSelectStyles.iconColor,
    _hover: nativeSelectStyles._hover,
    _focus: nativeSelectStyles._focus,
    _active: nativeSelectStyles._active,
    sx: nativeSelectStyles.sx,
  };

  const renderSlider = (opts: {
    label: string;
    value: number;
    onChange: (v: number) => void;
    min: number;
    max: number;
    step: number;
    marks: { value: number; label: string }[];
    disabled?: boolean;
  }) => (
    <Box px={1} pb={6}>
      <Slider
        focusThumbOnChange={false}
        aria-label={opts.label}
        colorScheme="blue"
        value={opts.value}
        onChange={opts.onChange}
        min={opts.min}
        max={opts.max}
        step={opts.step}
        isDisabled={opts.disabled}
      >
        {opts.marks.map(({ label, value }) => (
          <SliderMark key={value} value={value} {...labelStyles}>
            {label}
          </SliderMark>
        ))}
        <SliderTrack>
          <SliderFilledTrack />
        </SliderTrack>
        <SliderThumb />
      </Slider>
    </Box>
  );

  const warn = (text: string) => (
    <Badge colorScheme="orange" variant="subtle" fontSize="xs" whiteSpace="normal" textTransform="none" display="inline-block" px={2} py={1} rounded="md">
      {text}
    </Badge>
  );

  return (
    <Box minH="100vh">
      {/* ── Header ── */}
      <Flex
        maxW="1640px"
        mx="auto"
        px={{ base: 4, md: 6 }}
        pt={{ base: 5, md: 7 }}
        pb={{ base: 1, md: 2 }}
        gap={4}
        align="flex-start"
        justify="space-between"
      >
        <Box minW={0}>
          <Flex align="center" gap={{ base: 2, md: 3 }}>
            <Box color={card.accent} flexShrink={0} boxSize={{ base: "28px", md: "40px" }} sx={{ "& svg": { width: "100%", height: "100%" } }}>
              <Logo size={40} />
            </Box>
            <Text as="h1" fontWeight="bold" fontSize={{ base: "2xl", sm: "3xl", md: "4xl", xl: "5xl" }} lineHeight="1.05" letterSpacing="-0.025em">
              Photo Simulator
            </Text>
          </Flex>
          <Text mt={2} color={mutedText} fontSize={{ base: "sm", md: "md" }} maxW="60ch">
            {t.subtitle}
          </Text>
        </Box>
        <Flex gap={2} align="center" flexShrink={0}>
          <Select
            aria-label={t.language}
            size="sm"
            width={{ base: "92px", sm: "auto" }}
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            {...sel}
            bg={card.bg}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </Select>
          <Tooltip label={colorMode === "dark" ? t.lightMode : t.darkMode}>
            <IconButton
              aria-label="Toggle color mode"
              icon={colorMode === "dark" ? <FiSun /> : <FiMoon />}
              size="md"
              variant="outline"
              bg={card.bg}
              borderColor={borderColor}
              rounded="xl"
              onClick={toggleColorMode}
            />
          </Tooltip>
        </Flex>
      </Flex>

      <Flex
        maxW="1640px"
        mx="auto"
        px={{ base: 3, md: 6 }}
        py={{ base: 3, md: 5 }}
        gap={{ base: 3, md: 5 }}
        direction={{ base: "column", lg: "row" }}
        align={{ base: "stretch", lg: "flex-start" }}
      >
        {/* ── Left: diagram, results and controls ── */}
        <Stack flex="1" minW={0} spacing={{ base: 3, md: 5 }}>
          <Panel
            title={t.dofTitle}
            icon={TbFocus2}
            action={
              <Badge colorScheme={dofCharacter.color} px={2.5} py={0.5} rounded="full" fontSize="xs" textTransform="none">
                {dofCharacter.label}
              </Badge>
            }
          >
            <PhotographyGraphic
              distanceToSubjectInInches={distanceToSubjectInInches}
              nearFocalPointInInches={nearFocalPointInInches}
              farFocalPointInInches={farFocalPointInInches}
              farDistanceInInches={farDistanceInInches}
              subject={subject as keyof typeof SUBJECTS}
              focalLength={focalLengthInMillimeters}
              aperture={aperture}
              system={system}
              verticalFieldOfView={verticalFieldOfView}
              cameraHeight={cameraHeightInInches}
              minCameraHeight={CAMERA_HEIGHT_MIN}
              maxCameraHeight={CAMERA_HEIGHT_MAX}
              onChangeCameraHeight={setCameraHeightInInches}
              textColor={graphicTextColor}
              onChangeDistance={(val) => setDistanceToSubjectInInches(val)}
            />

            <SimpleGrid columns={{ base: 2, xl: 4 }} spacing={{ base: 2, md: 3 }} mt={4}>
              {[
                { label: t.near, sub: t.nearSub, icon: TbTarget, value: convertUnits(nearFocalPointInInches, 0) },
                { label: t.far, sub: t.farSub, icon: TbTarget, value: isInfinityFar ? "∞" : convertUnits(farFocalPointInInches, 0) },
                { label: t.total, sub: t.totalSub, icon: TbArrowsHorizontal, value: isInfinityFar ? "∞" : convertUnits(totalDofInches, 0), accent: true },
                { label: t.hyperfocal, sub: t.hyperSub, icon: TbMountain, value: convertUnits(hyperFocalDistanceInInches, 0) },
              ].map(({ label, sub, icon, value, accent }) => {
                const m = /^(.*?)\s*([a-zA-Z"'″′]+)$/.exec(value);
                const num = m ? m[1] : value;
                const unit = m ? m[2] : "";
                return (
                  <Box
                    key={label}
                    px={{ base: 3, md: 4 }}
                    py={{ base: 3, md: 4 }}
                    rounded="xl"
                    border="1px solid"
                    borderColor={accent ? card.accentBorder : borderColor}
                    bg={accent ? card.accentSoft : card.bg}
                    minW={0}
                  >
                    <Flex align="flex-start" gap={3}>
                      <Flex
                        align="center"
                        justify="center"
                        boxSize={{ base: 8, md: 9 }}
                        display={{ base: "none", sm: "flex" }}
                        rounded="full"
                        bg={accent ? card.bg : card.accentSoft}
                        color={card.accent}
                        flexShrink={0}
                      >
                        <Icon as={icon} boxSize={4} />
                      </Flex>
                      <Box minW={0}>
                        <Text fontSize="sm" fontWeight="bold" color={accent ? card.accent : undefined} lineHeight="short" wordBreak="break-word">
                          {label}
                        </Text>
                        <Text fontSize="xs" color={mutedText} lineHeight="short" display={{ base: "none", sm: "block" }}>
                          {sub}
                        </Text>
                      </Box>
                    </Flex>
                    <Text mt={{ base: 2, md: 3 }} fontSize={{ base: "2xl", md: "3xl" }} fontWeight="bold" letterSpacing="-0.02em" lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {num}
                      {unit && (
                        <Text as="span" fontSize={{ base: "md", md: "lg" }} fontWeight="semibold" ml={1}>
                          {unit}
                        </Text>
                      )}
                    </Text>
                  </Box>
                );
              })}
            </SimpleGrid>
            <Flex justify="flex-end" mt={3}>
              <Tooltip label={canSetHyperfocal ? t.hyperTipOk : fill(t.hyperTipFar, convertUnits(hyperFocalDistanceInInches, 0))}>
                <Button
                  size="sm"
                  variant="outline"
                  colorScheme="blue"
                  bg={card.bg}
                  leftIcon={<TbFocusCentered />}
                  isDisabled={!canSetHyperfocal}
                  onClick={() => setDistanceToSubjectInInches(Math.round(hyperFocalDistanceInInches))}
                >
                  {t.setHyperfocal}
                </Button>
              </Tooltip>
            </Flex>
          </Panel>

          {/* Gear */}
          <Panel
            title={t.panelSetup}
            icon={FiCamera}
            action={
              <Segmented
                label={t.units}
                size="xs"
                value={system}
                options={SYSTEMS.map((s) => ({ value: s, label: t[s] }))}
                onChange={(v) => setSystem(v)}
              />
            }
          >
            <SimpleGrid columns={{ base: 1, md: 2 }} spacingX={5} spacingY={4}>
              <Field label={t.camera} icon={FiCamera}>
                <Select {...sel} aria-label={t.camera} value={cameraId} onChange={(e) => selectCamera(e.target.value)}>
                  <option value="">— {t.manual} —</option>
                  {BRANDS.map((b) => (
                    <optgroup key={b} label={b}>
                      {CAMERAS.filter((c) => c.brand === b).map((c) => (
                        <option key={c.id} value={c.id}>
                          {b} {c.model}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              <Field label={t.lens} icon={TbAperture}>
                <Select {...sel} aria-label={t.lens} value={lensId} isDisabled={!camera} onChange={(e) => selectLens(e.target.value)}>
                  {!camera?.fixedLens && <option value="">— {t.manual} —</option>}
                  {Array.from(new Set(cameraLenses.map((l) => l.maker))).map((maker) => (
                    <optgroup key={maker} label={maker}>
                      {cameraLenses
                        .filter((l) => l.maker === maker)
                        .map((l) => (
                          <option key={l.id} value={l.id}>
                            {maker} {l.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              <Field label={t.sensor} icon={TbSquare}>
                <Select
                  {...sel}
                  aria-label={t.sensor}
                  value={sensor}
                  onChange={(evt) => {
                    if (!evt?.target?.value) return;
                    setSensor(evt.target.value);
                    resetGear();
                  }}
                >
                  {Object.entries(CIRCLES_OF_CONFUSION).map(([key]) => (
                    <option key={key} value={key}>
                      {sensorName(key)}
                    </option>
                  ))}
                  <option value="Custom">{sensorName("Custom")}</option>
                </Select>
                {isCustomSensor && (
                  <Flex gap={3} mt={2}>
                    {[
                      { l: t.width, v: customSensorWidth, set: setCustomSensorWidth },
                      { l: t.height, v: customSensorHeight, set: setCustomSensorHeight },
                    ].map(({ l, v, set }) => (
                      <Flex key={l} align="center" gap={2} flex="1">
                        <Text fontSize="xs" color={mutedText}>
                          {l}
                        </Text>
                        <Input size="sm" type="number" rounded="md" value={v} onChange={(e) => set(Number(e.target.value))} />
                      </Flex>
                    ))}
                  </Flex>
                )}
              </Field>
              <Field label={t.subject} icon={TbUser}>
                <Select
                  {...sel}
                  aria-label={t.subject}
                  value={subject}
                  onChange={(evt) => {
                    if (SUBJECTS[evt?.target?.value as keyof typeof SUBJECTS]) setSubject(evt.target.value);
                  }}
                >
                  {Object.entries(SUBJECTS).map(([key]) => (
                    <option key={key} value={key}>
                      {subjectName(key)}
                    </option>
                  ))}
                </Select>
              </Field>
            </SimpleGrid>
            {lens && (
              <Badge mt={3} colorScheme="blue" variant="subtle" px={2} py={1} fontSize="xs" rounded="md" textTransform="none" whiteSpace="normal">
                {lens.maker} · {isPrime ? `${lens.minFocal} mm` : `${lens.minFocal}–${lens.maxFocal} mm`} ·{" "}
                {lens.apertureWide === lens.apertureTele ? `f/${lens.apertureWide}` : `f/${lens.apertureWide}–${lens.apertureTele}`}
                {camera ? ` · ${camera.brand} ${camera.model}` : ""}
              </Badge>
            )}
          </Panel>

          {/* Focus & framing */}
          <Panel title={t.panelOptics} icon={TbAperture}>
            <SimpleGrid columns={{ base: 1, xl: 2 }} spacing={3}>
              <Field boxed label={t.distance} icon={TbRuler} value={convertUnits(distanceToSubjectInInches, 1)}>
                {renderSlider({
                  label: t.distance,
                  value: distanceToSubjectInInches,
                  onChange: setDistanceToSubjectInInches,
                  min: 10,
                  max: 400,
                  step: 1,
                  marks: thinMarks(distanceMarks, (m) => m.value, 10, 400, markGap),
                })}
              </Field>
              <Field boxed label={t.cameraHeight} icon={TbArrowsVertical} value={convertUnits(cameraHeightInInches, 1)}>
                {renderSlider({
                  label: t.cameraHeight,
                  value: cameraHeightInInches,
                  onChange: setCameraHeightInInches,
                  min: CAMERA_HEIGHT_MIN,
                  max: CAMERA_HEIGHT_MAX,
                  step: 1,
                  marks: thinMarks(cameraHeightMarks, (m) => m.value, CAMERA_HEIGHT_MIN, CAMERA_HEIGHT_MAX, markGap),
                })}
              </Field>
              <Field
                boxed
                label={t.focalLength}
                icon={TbZoomIn}
                value={`${Math.round(focalLengthInMillimeters)} mm`}
                hint={
                  sensor !== "35mm (full frame)" ? (
                    <Text fontSize="xs" color={mutedText}>
                      {fill(t.fullFrameEq, equivalentFocalLength)}
                    </Text>
                  ) : undefined
                }
              >
                <Flex align="flex-start" gap={3}>
                  <Image src={Fisheye} alt="Wide-angle lens" h="30px" mt="-6px" flexShrink={0} opacity={0.9} display={{ base: "none", sm: "block" }} />
                  <Box flex="1" minW={0}>
                    {renderSlider({
                      label: t.focalLength,
                      value: focalLengthInMillimeters,
                      onChange: changeFocal,
                      min: focalMin,
                      max: focalMax,
                      step: 1,
                      disabled: isPrime,
                      marks: thinMarks(focalMarks, (v) => v, focalMin, focalMax, markGap).map((v) => ({ value: v, label: String(v) })),
                    })}
                  </Box>
                  <Image src={Telephoto} alt="Telephoto lens" h="30px" mt="-6px" flexShrink={0} opacity={0.9} display={{ base: "none", sm: "block" }} />
                </Flex>
              </Field>
              <Field
                boxed
                label={t.aperture}
                icon={TbAperture}
                value={`f/${aperture.toFixed(1)}`}
                hint={hasDiffractionRisk ? warn(fill(t.diffraction, diffractionLimitFStop.toFixed(1))) : undefined}
              >
                {renderSlider({
                  label: t.aperture,
                  value: aperture,
                  onChange: setAperture,
                  min: apertureMin,
                  max: 22,
                  step: 0.1,
                  disabled: !!lens?.fixedAperture,
                  marks: thinMarks([0.8, 1.4, 1.8, 2.8, 4, 5.6, 8, 11, 16, 22], (v) => v, apertureMin, 22, markGap).map((v) => ({ value: v, label: String(v) })),
                })}
              </Field>
            </SimpleGrid>
          </Panel>

          {/* Quick presets */}
          <Panel title={t.presets} icon={TbBolt}>
            <Wrap spacing={2}>
              {COMMON_SETUPS.map((setup) => (
                <WrapItem key={setup.name}>
                  <Button
                    size="sm"
                    variant="outline"
                    rounded="full"
                    fontWeight="medium"
                    onClick={() => {
                      setFocalLengthInMillimeters(setup.focalLength);
                      setAperture(setup.aperture);
                      setSensor(setup.sensor);
                      setDistanceToSubjectInInches(setup.idealDistance);
                      resetGear();
                    }}
                  >
                    {setup.name}
                  </Button>
                </WrapItem>
              ))}
            </Wrap>
          </Panel>
        </Stack>

        {/* ── Right: monitor and camera settings ── */}
        <Stack
          w={{ base: "100%", lg: "420px" }}
          flexShrink={0}
          spacing={{ base: 3, md: 5 }}
          order={{ base: -1, lg: 0 }}
        >
          <Panel p={{ base: 3, md: 4 }}>
            {floating ? (
              <Flex align="center" justify="space-between" gap={3} border="1px dashed" borderColor={borderColor} rounded="xl" px={3} py={3}>
                <Text fontSize="sm" color={mutedText}>
                  {t.previewFloating}
                </Text>
                <Button size="sm" variant="outline" flexShrink={0} leftIcon={<TbPictureInPictureOff />} onClick={() => setFloating(false)}>
                  {t.dockPreview}
                </Button>
              </Flex>
            ) : (
              renderPreview(false)
            )}
          </Panel>
          {floating && (
            <FloatingPanel
              title={t.monitor}
              onDock={() => setFloating(false)}
              labels={{ dock: t.dockPreview, bigger: t.biggerPreview, smaller: t.smallerPreview, move: t.moveWindow }}
            >
              {renderPreview(true)}
            </FloatingPanel>
          )}

          {/* Camera position */}
          <Panel
            title={t.cameraPosition}
            icon={TbArrowsHorizontal}
            action={
              <Button
                size="xs"
                variant="ghost"
                leftIcon={<TbFocusCentered />}
                onClick={() => {
                  setCameraOffsetInches(0);
                  setCameraHeightInInches(CAMERA_HEIGHT_DEFAULT);
                }}
              >
                {t.centre}
              </Button>
            }
          >
            <Flex gap={4} align="center">
              <Joystick
                label={t.cameraPosition}
                onMove={(x, dt) => {
                  // left/right only; squared response gives fine control
                  const frameH = (distanceToSubjectInInches * sensorHeight) / focalLengthInMillimeters;
                  const v = clamp(frameH * JOYSTICK_FRAMES_PER_SEC, 2, 60) * Math.abs(x) * dt;
                  moveCamera(x * v, 0);
                }}
              />
              <Box flex="1" minW={0}>
                <Flex gap={4} fontSize="sm" fontWeight="semibold" sx={{ fontVariantNumeric: "tabular-nums" }}>
                  <Text>
                    ↔{" "}
                    {Math.round(cameraOffsetInches) === 0
                      ? "0"
                      : `${convertUnits(Math.abs(cameraOffsetInches), 0)} ${cameraOffsetInches < 0 ? t.left : t.right}`}
                  </Text>
                  <Text>↕ {convertUnits(cameraHeightInInches, 0)}</Text>
                </Flex>
                <Text fontSize="xs" color={mutedText} mt={1}>
                  {t.panHint}
                </Text>
              </Box>
            </Flex>
          </Panel>

          {/* Light */}
          <Panel title={t.light} icon={FiSun}>
            <Stack spacing={4}>
              <Field label={t.lightScene}>
                <Select size="sm" {...sel} aria-label={t.lightScene} value={sceneId} onChange={(e) => selectScene(e.target.value)}>
                  {SCENES.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {t.scenes[sc.id]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t.lightIntensity} value={`${lightBoost > 0 ? "+" : ""}${lightBoost.toFixed(1)} EV`}>
                <Slider focusThumbOnChange={false} aria-label={t.lightIntensity} value={lightBoost} min={-4} max={4} step={0.1} onChange={setLightBoost} colorScheme="yellow">
                  <SliderTrack>
                    <SliderFilledTrack />
                  </SliderTrack>
                  <SliderThumb />
                </Slider>
              </Field>
              <Field label={t.lightColor} value={`${lightK} K`}>
                <Slider focusThumbOnChange={false} aria-label={t.lightColor} value={lightK} min={2000} max={10000} step={100} onChange={setLightK} colorScheme="gray">
                  <SliderTrack bgGradient="linear(to-r, #ff8a2a, #ffd9a0, #ffffff, #cfe0ff, #8fb4ff)">
                    <SliderFilledTrack bg="transparent" />
                  </SliderTrack>
                  <SliderThumb />
                </Slider>
              </Field>
            </Stack>
          </Panel>

          {/* Camera settings */}
          <Panel
            title={t.cameraSettings}
            icon={TbAdjustmentsHorizontal}
            action={
              <Segmented
                label={t.cameraSettings}
                size="xs"
                value={expMode}
                options={[
                  { value: "M", label: t.modeM },
                  { value: "A", label: t.modeA },
                ]}
                onChange={(v) => setExpMode(v as "M" | "A")}
              />
            }
          >
            <Stack spacing={4}>
              <SimpleGrid columns={2} spacing={3}>
                <Field label={t.shutter}>
                  {expMode === "M" ? (
                    <Select size="sm" {...sel} aria-label={t.shutter} value={String(shutterM)} onChange={(e) => setShutterM(Number(e.target.value))}>
                      {SHUTTER_SPEEDS.map((v) => (
                        <option key={v} value={String(v)}>
                          {formatShutter(v)}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Text fontSize="lg" fontWeight="bold" lineHeight="32px" fontFamily="mono">
                      {formatShutter(shutter)}
                    </Text>
                  )}
                </Field>
                <Field label="ISO">
                  <Select size="sm" {...sel} aria-label="ISO" value={String(Math.max(iso, minIso))} onChange={(e) => setIso(Number(e.target.value))}>
                    {[...new Set([minIso, ...ISOS.filter((v) => v >= minIso)])].map((v) => (
                      <option key={v} value={String(v)}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </Field>
              </SimpleGrid>
              <Field label={t.profile} hint={isLog ? (
                <>
                  <Checkbox size="sm" isChecked={lutPreview} onChange={(e) => setLutPreview(e.target.checked)}>
                    {t.lutPreview}
                  </Checkbox>
                  <Text fontSize="xs" color={mutedText} mt={1}>
                    {fill(t.logTip, minIso)}
                  </Text>
                </>
              ) : undefined}>
                <Select size="sm" {...sel} aria-label={t.profile} value={isLog ? profileId : "standard"} onChange={(e) => setProfileId(e.target.value)}>
                  <option value="standard">{t.standard}</option>
                  {logProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name === "Log" && !camera ? t.logGeneric : p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t.wb} value={wbMode === "kelvin" ? `${wbManualK} K` : undefined}>
                <Select size="sm" {...sel} aria-label={t.wb} value={wbMode} onChange={(e) => setWbMode(e.target.value as WbMode)}>
                  {WB_MODES.map((m) => (
                    <option key={m} value={m}>
                      {t.wbModes[m]}
                    </option>
                  ))}
                </Select>
                {wbMode === "kelvin" && (
                  <Box mt={3} px={1}>
                    <Slider focusThumbOnChange={false} aria-label={t.wb} value={wbManualK} min={2500} max={10000} step={100} onChange={setWbManualK} colorScheme="gray">
                      <SliderTrack bgGradient="linear(to-r, #8fb4ff, #cfe0ff, #ffffff, #ffd9a0, #ff8a2a)">
                        <SliderFilledTrack bg="transparent" />
                      </SliderTrack>
                      <SliderThumb />
                    </Slider>
                  </Box>
                )}
              </Field>
              {hasShakeRisk && warn(fill(t.shake, shakeLimit))}
            </Stack>
          </Panel>

          {/* Filters */}
          <Panel title={t.filters} icon={TbCircleHalf2}>
            <Stack spacing={4}>
              <Field label={t.nd} value={ndId === "vnd" ? fill(t.stops, vndStops) : undefined}>
                <Select size="sm" {...sel} aria-label={t.nd} value={ndId} onChange={(e) => setNdId(e.target.value)}>
                  {ND_FILTERS.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.id === "none" ? t.none : n.id === "vnd" ? t.ndVariable : `${n.label} (${fill(t.stops, n.stops)})`}
                    </option>
                  ))}
                </Select>
                {ndId === "vnd" && (
                  <Box mt={3} px={1}>
                    <Slider focusThumbOnChange={false} aria-label={t.ndVariable} value={vndStops} min={1} max={9} step={0.5} onChange={setVndStops} colorScheme="gray">
                      <SliderTrack>
                        <SliderFilledTrack />
                      </SliderTrack>
                      <SliderThumb />
                    </Slider>
                  </Box>
                )}
              </Field>
              <Flex gap={6} wrap="wrap">
                <Flex as="label" align="center" gap={2} fontSize="sm" cursor="pointer">
                  <Switch size="sm" isChecked={cplOn} onChange={(e) => setCplOn(e.target.checked)} />
                  {t.cpl}
                </Flex>
                <Flex as="label" align="center" gap={2} fontSize="sm" cursor="pointer">
                  <Switch size="sm" isChecked={uvOn} onChange={(e) => setUvOn(e.target.checked)} />
                  {t.uv}
                </Flex>
              </Flex>
              {cplOn && (
                <Field label={t.cplRotation} value={`${cplRot}°`}>
                  <Box px={1}>
                    <Slider focusThumbOnChange={false} aria-label={t.cplRotation} value={cplRot} min={0} max={90} step={1} onChange={setCplRot} colorScheme="cyan">
                      <SliderTrack>
                        <SliderFilledTrack />
                      </SliderTrack>
                      <SliderThumb />
                    </Slider>
                  </Box>
                </Field>
              )}
              {filterStops > 0 && (
                <Text fontSize="xs" color={mutedText}>
                  {fill(t.filterLoss, Math.round(filterStops * 10) / 10)}
                </Text>
              )}
            </Stack>
          </Panel>
        </Stack>
      </Flex>

      <Flex
        maxW="1640px"
        mx="auto"
        px={{ base: 4, md: 6 }}
        pt={2}
        pb={8}
        gap={3}
        justify="space-between"
        align="center"
        wrap="wrap"
        fontSize="sm"
        color={mutedText}
      >
        <Link href="https://github.com/pradyothagb/photo-simulator" isExternal display="flex" alignItems="center" gap={2} _hover={{ color: card.accent }}>
          <FiGithub /> {t.github}
        </Link>
        <Flex align="center" gap={2}>
          <Box color={card.accent}><Logo size={16} /></Box>
          Photo Simulator
        </Flex>
      </Flex>

      <BackdropGallery
        isOpen={backdropsOpen}
        onClose={() => setBackdropsOpen(false)}
        scenes={SCENES}
        current={sceneId}
        onPick={selectScene}
        names={t.scenes}
        labels={{ title: t.backdrops, hint: t.backdropHint, close: t.close, groups: t.backdropGroups }}
      />
      <PhotoGallery isOpen={galleryOpen} onClose={() => setGalleryOpen(false)} photos={photos} onOpen={setViewerIndex} onDeleteAll={removeAllPhotos} labels={photoLabels} locale={lang} />
      <PhotoViewer
        photos={photos}
        index={viewerIndex}
        onIndex={setViewerIndex}
        onClose={() => setViewerIndex(null)}
        onDelete={removePhoto}
        labels={photoLabels}
        locale={lang}
      />
    </Box>
  );
}

export default App;
