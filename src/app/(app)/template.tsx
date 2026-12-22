/** Made again for every page of the app, so its entrance plays each time. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in flex min-h-0 min-w-0 flex-1">{children}</div>;
}
