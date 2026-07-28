export default function Skeleton({ width = '100%', height = 16, style = {} }) {
  return <div className="skeleton" style={{ width, height, ...style }} />;
}

export function BusinessCardSkeleton() {
  return (
    <div className="card">
      <Skeleton width={70} height={18} style={{ marginBottom: 10 }} />
      <Skeleton width="80%" height={20} style={{ marginBottom: 8 }} />
      <Skeleton width="50%" height={13} style={{ marginBottom: 10 }} />
      <Skeleton width={90} height={14} />
    </div>
  );
}
