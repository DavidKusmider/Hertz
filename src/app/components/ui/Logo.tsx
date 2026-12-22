import clsx from "clsx";

// Two periods of 42 units: moving by one period looks the same again.
const WAVE = "M-42 32c7.6-12 13.4-12 21 0s13.4 12 21 0s13.4-12 21 0s13.4 12 21 0";

/**
 * The H of Hertz: two people, and the wave between them.
 * Each look moves it in its own way (see "Logo" in globals.css).
 */
const Logo: React.FC<{ className?: string, label?: string }> = ({ className, label }) => (
  <svg viewBox="0 0 64 64" className={clsx("logo", className)} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
    <svg x="11" y="0" width="42" height="64" viewBox="0 0 42 64">
      <g className="logo-line">
        <path className="logo-wave logo-echo" d={WAVE} />
        <path className="logo-wave logo-echo" d={WAVE} />
        <path className="logo-wave" d={WAVE} />
      </g>
      <g className="logo-bars">
        {[7, 14, 21, 28, 35].map((x, index) => <path key={x} d={`M${x} 20V44`} style={{ "--i": index } as React.CSSProperties} />)}
      </g>
      <circle className="logo-dot" cx="21" cy="32" r="5" />
    </svg>
    <path className="logo-post" d="M11 9V55" />
    <path className="logo-post" d="M53 9V55" />
  </svg>
);

export default Logo;
