import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';

import { LandingCategoryIcon } from '@components/landing/LandingCategoryIcon';
import {
  CONTACT_EMAIL,
  LANDING_CATEGORIES,
  LANDING_COPY,
} from '@constants/landingCopy';
import { Routes } from '@constants/Routes';

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<(typeof LANDING_CATEGORIES)[number]['key']>(
    LANDING_CATEGORIES[0].key,
  );
  const t = LANDING_COPY.fr;
  const year = useMemo(() => new Date().getFullYear(), []);
  const selected =
    LANDING_CATEGORIES.find((c) => c.key === activeCategory) ?? LANDING_CATEGORIES[0];

  useEffect(() => {
    const root = document.documentElement;
    const prevPad = root.style.scrollPaddingTop;
    root.lang = 'fr';
    root.style.scrollPaddingTop = '115px';
    document.title = 'Quizz+ — Présentation';
    return () => {
      root.style.scrollPaddingTop = prevPad;
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openMail = (subject: string) => {
    const encoded = encodeURIComponent(subject);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encoded}`;
  };

  return (
    <div className="lp-root">
      <header className="lp-nav-shell">
        <div className="lp-wrap lp-nav">
          <a
            href="#accueil"
            className="lp-brand"
            aria-label="Quizz+ accueil"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('accueil');
            }}
          >
            <img src="/assets/icons/logo.png" alt="" width={36} height={36} />
            <span className="lp-brand-text">
              uizz<span>+</span>
            </span>
          </a>

          <div
            className={clsx('lp-nav-backdrop', menuOpen && 'lp-nav-backdrop--open')}
            aria-hidden={!menuOpen}
            onClick={() => setMenuOpen(false)}
          />

          <nav
            id="lp-mobile-nav"
            className={clsx('lp-nav-links', menuOpen && 'lp-nav-links--open')}
            aria-label="Navigation principale"
          >
            <button type="button" style={{ '--i': 0 } as CSSProperties} onClick={() => scrollTo('comment-jouer')}>
              {t.nav.how}
            </button>
            <button type="button" style={{ '--i': 1 } as CSSProperties} onClick={() => scrollTo('univers')}>
              {t.nav.themes}
            </button>
            <button type="button" style={{ '--i': 2 } as CSSProperties} onClick={() => scrollTo('challenges')}>
              {t.nav.challenges}
            </button>
            <button type="button" style={{ '--i': 3 } as CSSProperties} onClick={() => scrollTo('partenaires')}>
              {t.nav.partners}
            </button>
            <button type="button" style={{ '--i': 4 } as CSSProperties} onClick={() => scrollTo('contact')}>
              {t.nav.contact}
            </button>
            <div className="lp-nav-mobile-cta" style={{ '--i': 5 } as CSSProperties}>
              <Link to={Routes.LOGIN} className="lp-btn lp-btn--ghost lp-btn--small" onClick={() => setMenuOpen(false)}>
                {t.nav.login}
              </Link>
              <Link to={Routes.TRY_EXPRESS} className="lp-btn lp-btn--gold lp-btn--small" onClick={() => setMenuOpen(false)}>
                {t.nav.try}
              </Link>
            </div>
          </nav>

          <div className="lp-nav-actions">
            <Link to={Routes.LOGIN} className="lp-btn lp-btn--ghost lp-btn--small lp-nav-desktop-only">
              {t.nav.login}
            </Link>
            <Link to={Routes.TRY_EXPRESS} className="lp-btn lp-btn--gold lp-btn--small lp-nav-desktop-only">
              {t.nav.try}
            </Link>
            <button
              type="button"
              className={clsx('lp-burger', menuOpen && 'lp-burger--open')}
              aria-expanded={menuOpen}
              aria-controls="lp-mobile-nav"
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-hero" id="accueil">
          <div className="lp-hero-media lp-hero-media--desktop" aria-hidden>
            <img
              src="https://res.cloudinary.com/dhivn2ahm/image/upload/v1795671434/1_rnhtcd.gif"
              alt=""
              width={1280}
              height={720}
              decoding="async"
              fetchPriority="high"
            />
          </div>
          <div className="lp-hero-scrim" aria-hidden />
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="lp-eyebrow lp-gold">{t.hero.eyebrow}</p>
              <h1>
                {t.hero.titleLine1}
                <br />
                {t.hero.titleLine2Before} <em>{t.hero.titleAccent}</em>
              </h1>
              <p className="lp-intro">{t.hero.lead}</p>
              <div className="lp-hero-actions">
                <Link to={Routes.TRY_EXPRESS} className="lp-btn lp-btn--gold">
                  {t.hero.cta}
                </Link>
                <button type="button" className="lp-text-link" onClick={() => scrollTo('comment-jouer')}>
                  {t.hero.secondary}
                </button>
              </div>
              <div className="lp-hero-bottom">
                {t.hero.pills.map((pill) => (
                  <span key={pill}>{pill}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="lp-hero-media lp-hero-media--mobile" aria-hidden>
            <img
              src="https://res.cloudinary.com/dhivn2ahm/image/upload/v1795669968/Gemini_Generated_Gif_ki38uqki38uqki38_hvlsb8.gif"
              alt=""
              width={640}
              height={640}
              decoding="async"
              loading="lazy"
            />
          </div>
        </section>

        <section id="comment-jouer">
          <div className="lp-wrap">
            <div className="lp-section-heading">
              <div>
                <p className="lp-eyebrow">{t.how.eyebrow}</p>
                <h2>
                  {t.how.titleLine1}
                  <br />
                  {t.how.titleLine2}
                </h2>
              </div>
              <p className="lp-aside">{t.how.aside}</p>
            </div>
            <div className="lp-steps">
              {t.how.steps.map((step) => (
                <article key={step.title} className="lp-step">
                  <div className="lp-step-symbol" aria-hidden>
                    {step.symbol}
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-themes" id="univers">
          <div className="lp-wrap lp-themes-layout">
            <div>
              <p className="lp-eyebrow">{t.themes.eyebrow}</p>
              <h2>{t.themes.title}</h2>
              <p className="lp-intro">{t.themes.lead}</p>
            </div>
            <div>
              <div className="lp-category-list" aria-label="Catégories de quiz">
                {LANDING_CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    className="lp-category"
                    aria-pressed={activeCategory === cat.key}
                    onClick={() => setActiveCategory(cat.key)}
                  >
                    <LandingCategoryIcon name={cat.icon} />
                    {cat.title}
                  </button>
                ))}
              </div>
              <div className="lp-category-detail" aria-live="polite">
                <h3>{selected.title}</h3>
                <p>{selected.description}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-challenge" id="challenges">
          <div className="lp-wrap lp-challenge-layout">
            <div>
              <p className="lp-eyebrow">{t.challenge.eyebrow}</p>
              <h2>
                {t.challenge.titleLine1}
                <br />
                {t.challenge.titleLine2}
              </h2>
              <p className="lp-intro">{t.challenge.lead}</p>
              <button
                type="button"
                className="lp-btn lp-btn--outline"
                onClick={() => openMail('Règles challenges Quizz+')}
              >
                {t.challenge.cta}
              </button>
            </div>
            <div className="lp-challenge-visual">
              <div>
                <p className="lp-challenge-card-label">{t.challenge.cardLabel}</p>
                <h3>
                  {t.challenge.cardTitleLine1}
                  <br />
                  {t.challenge.cardTitleLine2}
                </h3>
                {t.challenge.checks.map((line) => (
                  <div key={line} className="lp-checkline">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="lp-different" id="pourquoi">
          <div className="lp-wrap lp-different-layout">
            <div>
              <p className="lp-eyebrow lp-gold">{t.why.eyebrow}</p>
              <h2>
                {t.why.titleLine1}
                <br />
                {t.why.titleLine2}
                <br />
                {t.why.titleLine3}
              </h2>
              <p className="lp-intro">{t.why.lead}</p>
            </div>
            <div>
              {t.why.items.map((item) => (
                <article key={item.title} className="lp-difference-row">
                  <div className="lp-difference-icon" aria-hidden>
                    {item.icon}
                  </div>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-partners" id="partenaires">
          <div className="lp-wrap lp-partners-content">
            <div>
              <p className="lp-eyebrow">{t.partners.eyebrow}</p>
              <h2>
                {t.partners.titleLine1}
                <br />
                {t.partners.titleLine2}
              </h2>
              <p className="lp-intro">{t.partners.lead}</p>
            </div>
            <div className="lp-partner-aside">
              <button
                type="button"
                className="lp-btn lp-btn--dark"
                onClick={() => openMail('Partenariat Quizz+')}
              >
                {t.partners.cta}
              </button>
              <p>{t.partners.aside}</p>
            </div>
          </div>
        </section>

        <section className="lp-faq" id="faq">
          <div className="lp-wrap lp-faq-layout">
            <div>
              <p className="lp-eyebrow">{t.faq.eyebrow}</p>
              <h2>
                {t.faq.titleLine1}
                <br />
                {t.faq.titleLine2}
              </h2>
            </div>
            <div>
              {t.faq.items.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-contact" id="contact">
          <div className="lp-wrap">
            <div className="lp-contact-inner">
              <div>
                <h2>{t.contact.title}</h2>
                <p>{t.contact.lead}</p>
              </div>
              <button
                type="button"
                className="lp-btn lp-btn--dark"
                onClick={() => openMail('Contact Quizz+')}
              >
                {t.contact.cta}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-inner">
          <div>
            <a
              href="#accueil"
              className="lp-brand lp-brand--footer"
              aria-label="Quizz+ accueil"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('accueil');
              }}
            >
              <img src="/assets/icons/logo.png" alt="" width={32} height={32} />
              <span className="lp-brand-text">
                uizz<span>+</span>
              </span>
            </a>
            <p className="lp-footer-note">{t.footer.tagline}</p>
            <p className="lp-footer-note">© {year} Quizz+. {t.footer.rights}</p>
          </div>
          <div className="lp-footer-links">
            <Link to={Routes.PRIVACY}>{t.footer.privacy}</Link>
            <Link to={Routes.TERMS}>{t.footer.terms}</Link>
            <button type="button" onClick={() => scrollTo('contact')}>
              {t.nav.contact}
            </button>
            <Link to={Routes.LOGIN}>{t.nav.login}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
