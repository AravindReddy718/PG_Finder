export function PropertyCardSkeleton() {
  return (
    <div className="property-card skeleton-card" aria-hidden="true">
      <div className="skeleton-box skeleton-media" />
      <div className="property-card-body">
        <div className="skeleton-line skeleton-line--lg" />
        <div className="skeleton-line skeleton-line--md" />
        <div className="skeleton-line skeleton-line--sm" />
        <div className="skeleton-actions">
          <div className="skeleton-box skeleton-btn" />
          <div className="skeleton-box skeleton-btn" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="property-grid">
      {Array.from({ length: count }).map((_, idx) => (
        <PropertyCardSkeleton key={idx} />
      ))}
    </div>
  );
}
