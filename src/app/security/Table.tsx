/** Wide on a phone: it scrolls inside its own frame. */
const Table: React.FC<{ title: string, head: string[], rows: React.ReactNode[][] }> = ({ title, head, rows }) => (
  <div className="mt-6 overflow-x-auto rounded-panel border border-line bg-surface" tabIndex={0} role="group" aria-label={title}>
    <table className="facts">
      <thead><tr>{head.map((name, index) => (name ? <th key={index} scope="col">{name}</th> : <td key={index} />))}</tr></thead>
      <tbody>
        {rows.map(([name, ...cells], index) => (
          <tr key={index}><th scope="row">{name}</th>{cells.map((cell, at) => <td key={at}>{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default Table;
