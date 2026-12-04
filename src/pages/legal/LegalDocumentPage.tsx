import { Link } from 'react-router-dom';
import type { LegalSection } from '@constants/legalContent';
import {
  LEGAL_APP_NAME,
  LEGAL_COMPANY,
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  LEGAL_SITE_URL,
} from '@constants/legalContent';
import { Routes } from '@constants/Routes';
import { LandingSocialLinks } from '@components/landing/LandingSocialLinks';

type Props = {
  title: string;
  intro: string;
  sections: LegalSection[];
  alternate?: { label: string; href: string };
};

function sectionId(title: string) {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function LegalDocumentPage({ title, intro, sections, alternate }: Props) {
  return (
    <div className="legal-page">
      <div className="legal-noise" aria-hidden />

      <header className="legal-nav">
        <Link to={Routes.LANDING} className="legal-brand">
          <img src="/assets/icons/logo.png" alt="Quizz+" width={36} height={36} />
          <span>{LEGAL_APP_NAME}</span>
        </Link>
        <nav className="legal-nav-actions" aria-label="Navigation légale">
          <Link to={Routes.LANDING} className="legal-link">
            Accueil
          </Link>
          <Link to={Routes.LOGIN} className="legal-btn legal-btn--ghost">
            Connexion
          </Link>
          <Link to={Routes.LOGIN} className="legal-btn legal-btn--gold">
            Jouer
          </Link>
        </nav>
      </header>

      <main className="legal-shell">
        <aside className="legal-toc" aria-label="Sommaire">
          <p className="legal-toc-kicker">Sommaire</p>
          <ol>
            {sections.map((section) => (
              <li key={section.title}>
                <a href={`#${sectionId(section.title)}`}>{section.title.replace(/^\d+\.\s*/, '')}</a>
              </li>
            ))}
          </ol>
          {alternate ? (
            <Link to={alternate.href} className="legal-toc-alt">
              {alternate.label}
            </Link>
          ) : null}
        </aside>

        <article className="legal-doc">
          <p className="legal-kicker">Documents légaux · {LEGAL_COMPANY}</p>
          <h1>{title}</h1>
          <p className="legal-meta">Dernière mise à jour : {LEGAL_LAST_UPDATED}</p>
          <p className="legal-intro">{intro}</p>

          {sections.map((section) => (
            <section
              key={section.title}
              id={sectionId(section.title)}
              className="legal-section"
            >
              <h2>{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}

          <div className="legal-doc-footer">
            {alternate ? (
              <p>
                Voir aussi : <Link to={alternate.href}>{alternate.label}</Link>
              </p>
            ) : null}
            <p>
              Questions :{' '}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>
            </p>
          </div>
        </article>
      </main>

      <footer className="legal-footer">
        <div className="legal-footer-inner">
          <div className="legal-footer-brand">
            <img src="/assets/icons/logo.png" alt="" width={32} height={32} />
            <div>
              <strong>{LEGAL_APP_NAME}</strong>
              <p>
                © {new Date().getFullYear()} {LEGAL_COMPANY} ·{' '}
                <a href={LEGAL_SITE_URL}>{LEGAL_SITE_URL.replace('https://', '')}</a>
              </p>
            </div>
          </div>
          <LandingSocialLinks className="legal-footer-social" label="Réseaux" />
        </div>
      </footer>
    </div>
  );
}
