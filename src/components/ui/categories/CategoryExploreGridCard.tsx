import { getCategoryCoverUrl } from '@utils/categoryCoverUrl';

interface CategoryExploreGridCardProps {
  name: string;
  slug: string;
  coverUrl?: string | null;
  onPress: () => void;
}

export function CategoryExploreGridCard({ name, slug, coverUrl, onPress }: CategoryExploreGridCardProps) {
  const uri = getCategoryCoverUrl(slug, coverUrl);

  return (
    <button
      type="button"
      className="cat-grid-card"
      aria-label={`Catégorie ${name}`}
      onClick={onPress}
    >
      <img src={uri} alt="" />
      <span className="cat-grid-card-fade">
        <span className="cat-grid-card-title">{name}</span>
      </span>
    </button>
  );
}
