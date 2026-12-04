type CategoryIconKey =
  | 'general'
  | 'history'
  | 'geography'
  | 'science'
  | 'sport'
  | 'entertainment'
  | 'business';

export function LandingCategoryIcon({ name }: { name: CategoryIconKey }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      {name === 'general' ? (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M7 12h10M12 7v10" />
        </>
      ) : null}
      {name === 'history' ? <path d="M5 5h14v14H5zM8 9h8M8 12h8M8 15h5" /> : null}
      {name === 'geography' ? (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c-5 5-5 11 0 16M12 4c5 5 5 11 0 16" />
        </>
      ) : null}
      {name === 'science' ? (
        <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 14h8" />
      ) : null}
      {name === 'sport' ? (
        <path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v3a4 4 0 0 0 4 4M17 6h3v3a4 4 0 0 1-4 4M12 15v5M8 21h8" />
      ) : null}
      {name === 'entertainment' ? <path d="M4 6h16v14H4zM4 10h16M7 3l3 3M13 3l3 3" /> : null}
      {name === 'business' ? <path d="M4 8h16v12H4zM8 8V4h8v4M4 13h16M10 13v3h4v-3" /> : null}
    </svg>
  );
}
