const letters = [["H", 135], ["e", 95], ["r", 60], ["t", 70], ["z", 145]] as const;

/** "Hertz", with letters that are compressed and stretched like a wave. */
const Wordmark: React.FC<{ className?: string }> = ({ className }) => (
  <span role="img" aria-label="Hertz" className={`wordmark ${className ?? ""}`}>
    {letters.map(([letter, width], index) => (
      <span key={letter} aria-hidden="true" style={{ "--w": `${width}%`, "--i": index } as React.CSSProperties}>{letter}</span>
    ))}
  </span>
);

export default Wordmark;
