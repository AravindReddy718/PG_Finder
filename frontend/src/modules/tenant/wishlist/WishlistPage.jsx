import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { PropertyCard } from '../../../components/PropertyCard';
import { SkeletonGrid } from '../../../components/SkeletonCard';
import { CompareBar } from '../../../components/CompareBar';
import { useWishlist } from '../../../context/WishlistContext';
import { HeartIcon, SearchIcon } from '../../../components/Icons';

export function WishlistPage() {
  const { wishlistProperties, wishlistCount, loading } = useWishlist();

  return (
    <DashboardLayout
      title="Saved Wishlist"
      subtitle="Review your favourite PG accommodations, check live bed availability, and compare options."
    >
      <div className="page-header-actions">
        <div className="wishlist-count-summary">
          <HeartIcon size={18} filled />
          <strong>
            {wishlistCount} Saved {wishlistCount === 1 ? 'PG' : 'PGs'}
          </strong>
        </div>

        <Link to="/search" className="btn btn-primary">
          <SearchIcon size={16} /> Explore More PGs
        </Link>
      </div>

      {loading ? (
        <SkeletonGrid count={3} />
      ) : wishlistProperties.length === 0 ? (
        <div className="panel-card empty-state-card">
          <div className="empty-icon-ring">
            <HeartIcon size={28} />
          </div>
          <h3>Your wishlist is empty</h3>
          <p>
            Tap the heart button on any PG listing during search or while viewing PG details to
            save your favourite accommodations here.
          </p>
          <Link to="/search" className="btn btn-primary">
            Browse PG Accommodations
          </Link>
        </div>
      ) : (
        <div className="property-grid">
          {wishlistProperties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}

      <CompareBar />
    </DashboardLayout>
  );
}
