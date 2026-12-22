import clsx from "clsx";

// Four slow waves. The drawing is twice as wide as the screen and moves by half of itself, so the loop has no end.
const CURVE = `M0 20 Q150 4 300 20 ${Array.from({ length: 7 }, (_, i) => `T${(i + 2) * 300} 20`).join(" ")}`;

/** A quiet line between two sections. className: the colour above (bg-…), and the one below (fill-…). */
const Edge: React.FC<{ className: string }> = ({ className }) => (
  <div aria-hidden="true" className={clsx("wave-canvas h-6 overflow-hidden md:h-9", className)}>
    <svg viewBox="0 0 2400 40" preserveAspectRatio="none" className="edge h-full w-[200%]">
      <path d={`${CURVE} V41 H0 Z`} />
      <path d={CURVE} fill="none" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.45" vectorEffect="non-scaling-stroke" />
    </svg>
  </div>
);

export default Edge;
