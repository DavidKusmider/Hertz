/** Three dots, moved by the look. The words are given to screen readers next to it. */
const TypingDots: React.FC<{ className?: string }> = ({ className = "" }) => (
  <span className={`typing-dots ${className}`} aria-hidden="true"><i /><i /><i /></span>
);

export default TypingDots;
