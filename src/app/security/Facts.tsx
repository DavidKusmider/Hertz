/** Short answers, two next to each other. */
const Facts: React.FC<{ items: [string, string][] }> = ({ items }) => (
  <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
    {items.map(([name, text]) => <div key={name}><dt className="mb-1 break-words font-semibold">{name}</dt><dd className="break-words">{text}</dd></div>)}
  </dl>
);

export default Facts;
