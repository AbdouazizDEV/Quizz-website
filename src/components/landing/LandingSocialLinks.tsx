import { LANDING_SOCIAL_LINKS, type SocialLink } from '@constants/socialLinks';

function SocialGlyph({ id }: { id: SocialLink['id'] }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'currentColor',
    'aria-hidden': true as const,
  };

  switch (id) {
    case 'instagram':
      return (
        <svg {...common}>
          <path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm0 2A3.8 3.8 0 0 0 4 7.8v8.4A3.8 3.8 0 0 0 7.8 20h8.4a3.8 3.8 0 0 0 3.8-3.8V7.8A3.8 3.8 0 0 0 16.2 4H7.8zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg {...common}>
          <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h3l1-3h-4V10c0-.6.4-1 1-1z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg {...common}>
          <path d="M14.5 3c.4 2.3 1.8 4.1 4 4.6v2.3c-1.4-.1-2.7-.6-3.8-1.4v6.2a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v2.5a3.2 3.2 0 1 0 2.3 3.1V3h2.3z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg {...common}>
          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 5 12 5 12 5s-6 0-7.7.3A2.7 2.7 0 0 0 2.4 7.2 28 28 0 0 0 2 12a28 28 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9C6 19 12 19 12 19s6 0 7.7-.3a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg {...common}>
          <path d="M6.4 9.2H3.7V20h2.7V9.2zM5 4.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM20.3 20h-2.7v-5.6c0-1.5-.5-2.5-1.8-2.5-1 0-1.5.7-1.8 1.3-.1.2-.1.5-.1.8V20h-2.7s0-8.7 0-10.8h2.7v1.5c.4-.6 1.4-1.7 3.3-1.7 2.4 0 4.2 1.6 4.2 5V20z" />
        </svg>
      );
    default:
      return null;
  }
}

type Props = {
  className?: string;
  label?: string;
};

export function LandingSocialLinks({ className, label }: Props) {
  return (
    <div className={className}>
      {label ? <p className="lp-social-label">{label}</p> : null}
      <ul className="lp-social-list" aria-label="Réseaux sociaux Quizz+">
        {LANDING_SOCIAL_LINKS.map((item) => (
          <li key={item.id}>
            <a
              className={`lp-social-btn lp-social-btn--${item.id}`}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              title={item.label}
            >
              <SocialGlyph id={item.id} />
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
