export default function StatCard({
  title,
  value,
  color,
}) {
  return (
    <div
      className="stat-card"
      style={{
        borderTop: `4px solid ${color}`,
      }}
    >
      <h2>{value}</h2>
      <p>{title}</p>
    </div>
  );
}