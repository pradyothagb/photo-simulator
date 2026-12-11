import { useEffect, useRef, useState } from "react";
import { Box, useColorModeValue } from "@chakra-ui/react";

type Props = {
  /**
   * Called every animation frame while the knob is deflected, with the
   * deflection (-1..1; +x right) and the elapsed seconds.
   */
  onMove: (x: number, dt: number) => void;
  size?: number;
  label: string;
};

// Left/right joystick: drag the knob along the track and hold it there to
// keep moving; let go and it springs back. Left/right arrow keys nudge.
export default function Joystick({ onMove, size = 112, label }: Props) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState(0); // -1..1
  const knobRef = useRef(knob);
  knobRef.current = knob;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const activeRef = useRef(false);

  const width = size * 1.5;
  const height = size * 0.5;
  const knobSize = height - 10;
  const travel = (width - knobSize) / 2 - 5;

  // Animation loop: runs only while the knob is off-centre.
  const deflected = knob !== 0;
  useEffect(() => {
    if (!deflected) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      onMoveRef.current(knobRef.current, dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [deflected]);

  function update(evt: React.PointerEvent) {
    const rect = baseRef.current!.getBoundingClientRect();
    let x = (evt.clientX - (rect.left + rect.width / 2)) / travel;
    x = Math.max(-1, Math.min(1, x));
    if (Math.abs(x) < 0.08) x = 0; // small dead zone so a tap doesn't drift
    setKnob(x);
  }

  function onPointerDown(evt: React.PointerEvent<HTMLDivElement>) {
    activeRef.current = true;
    baseRef.current?.setPointerCapture?.(evt.pointerId);
    update(evt);
  }
  function onPointerMove(evt: React.PointerEvent<HTMLDivElement>) {
    if (activeRef.current) update(evt);
  }
  function release(evt: React.PointerEvent<HTMLDivElement>) {
    activeRef.current = false;
    baseRef.current?.releasePointerCapture?.(evt.pointerId);
    setKnob(0);
  }

  function onKeyDown(evt: React.KeyboardEvent) {
    const d = evt.key === "ArrowLeft" ? -1 : evt.key === "ArrowRight" ? 1 : 0;
    if (!d) return;
    evt.preventDefault();
    onMove(d, 0.25); // a quarter-second push at full deflection
  }

  const baseBg = useColorModeValue("gray.100", "gray.700");
  const baseBorder = useColorModeValue("gray.300", "gray.500");
  const knobBg = useColorModeValue("blue.500", "blue.300");
  const tick = useColorModeValue("gray.400", "gray.400");

  return (
    <Box
      ref={baseRef}
      role="application"
      aria-label={label}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
      position="relative"
      w={`${width}px`}
      h={`${height}px`}
      flexShrink={0}
      rounded="full"
      bg={baseBg}
      border="2px solid"
      borderColor={baseBorder}
      cursor="grab"
      userSelect="none"
      style={{ touchAction: "pan-y" }}
      _focusVisible={{ outline: "2px solid", outlineColor: knobBg, outlineOffset: "2px" }}
    >
      {/* left / right arrows */}
      {[
        { left: "7px", transform: "translateY(-50%) rotate(-90deg)" },
        { right: "7px", transform: "translateY(-50%) rotate(90deg)" },
      ].map((pos, i) => (
        <Box
          key={i}
          position="absolute"
          top="50%"
          w={0}
          h={0}
          borderLeft="5px solid transparent"
          borderRight="5px solid transparent"
          borderBottom="7px solid"
          borderBottomColor={tick}
          {...pos}
        />
      ))}
      <Box
        position="absolute"
        w={`${knobSize}px`}
        h={`${knobSize}px`}
        left="50%"
        top="50%"
        rounded="full"
        bg={knobBg}
        shadow="md"
        style={{
          transform: `translate(calc(-50% + ${knob * travel}px), -50%)`,
          transition: activeRef.current ? "none" : "transform 120ms ease-out",
        }}
      />
    </Box>
  );
}
