import { keyWave } from "@/utils/wave";

/** The wave of a person's key. A flat line means: no key yet. */
const KeyWave: React.FC<{ signal: string | null, className?: string }> = ({ signal, className }) => (
  <svg viewBox="0 0 180 32" preserveAspectRatio="none" aria-hidden="true" className={`key-wave overflow-visible ${className ?? ""}`}>
    <path
      d={signal ? keyWave(signal, 180, 30, 1.6) : "M0 16H180"}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

export default KeyWave;
