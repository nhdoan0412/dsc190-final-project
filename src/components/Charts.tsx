export function BarChart({
  title,
  data,
  note,
}: {
  title: string;
  data: { label: string; count: number }[];
  note?: string;
}) {
  const maximum = Math.max(1, ...data.map((row) => row.count));
  return (
    <section className="panel">
      <div className="section-heading">
        <h3>{title}</h3>
      </div>
      {note && <p className="muted chart-note">{note}</p>}
      {data.length ? (
        <ul className="bars" aria-label={title}>
          {data.map((row) => (
            <li key={row.label}>
              <span>{row.label}</span>
              <div className="bar-track" aria-hidden="true">
                <div style={{ width: `${(row.count / maximum) * 100}%` }} />
              </div>
              <strong>{row.count}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No submitted applications yet.</p>
      )}
    </section>
  );
}
