export function ArenaMark({
  name,
  acronym,
  logoUrl,
  color,
}: {
  name: string;
  acronym?: string | null;
  logoUrl?: string | null;
  color?: string;
}) {
  if (logoUrl) return <img className="arena-mark" src={logoUrl} alt="" />;
  return (
    <span className="arena-mark is-fallback" style={color ? { background: color } : undefined}>
      {(acronym || name).slice(0, 3).toUpperCase()}
    </span>
  );
}
