interface EmptyStateProps {
  title: string;
  /** It is the whole page, so its title is the main heading. */
  isPage?: boolean;
  children?: React.ReactNode;
}

/** A silent line, and what to do next. */
const EmptyState: React.FC<EmptyStateProps> = ({ title, isPage, children }) => (
  <div className="grid h-full flex-1 place-items-center p-6">
    <div className="flex max-w-sm flex-col items-center gap-3 text-center">
      <svg viewBox="0 0 160 32" className="mb-2 w-40 text-muted" aria-hidden="true">
        <path d="M0 16H58c4 0 4-10 8-10s5 20 10 20 5-14 9-14 4 4 8 4h67" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" pathLength={100} className="quiet-line" />
      </svg>
      {isPage ? <h1 className="display text-2xl">{title}</h1> : <h2 className="display text-xl">{title}</h2>}
      {children && <div className="text-muted">{children}</div>}
    </div>
  </div>
);

export default EmptyState;
