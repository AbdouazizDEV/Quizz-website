import { useState } from 'react';
import { ArenaPedigree } from './ArenaPedigree';
import { ARENA_REWARDS, campusColor, type ArenaCampusVisual } from './arenaVisuals';
import { ArenaMark } from './ArenaMark';

const STEPS = [
  {
    id: 'qualif',
    title: 'Qualifications digitales',
    when: '4–8 ou 11–15 janvier',
    text: 'Une seule vague par campus. Cinq missions de dix questions, cinq jours.',
  },
  {
    id: 'top20',
    title: 'Top 20 campus',
    when: '9 et 16 janvier',
    text: 'Classement provisoire, recours, puis les 20 meilleurs de chaque campus.',
  },
  {
    id: 'finales',
    title: 'Finales campus',
    when: '18–22 janvier',
    text: 'Cinq finales physiques. 20 joueurs, dix duels, dix représentants, puis le podium.',
  },
  {
    id: 'champions',
    title: 'Champions Week',
    when: '25–28 janvier',
    text: 'Les 50 représentants s’affrontent en ligne.',
  },
  {
    id: 'annonce',
    title: 'Annonce nationale',
    when: '29 janvier',
    text: 'Les 20 finalistes de la Grande Finale sont révélés.',
  },
  {
    id: 'gf',
    title: 'Grande Finale',
    when: '30 janvier 2027',
    text: '20 → 10 → 5 → 3 → 1. Un champion. La Campus Cup désigne le campus de la saison.',
  },
] as const;

export function ArenaJourney({ campuses }: { campuses: ArenaCampusVisual[] }) {
  const [panel, setPanel] = useState<'parcours' | 'recompenses' | 'tableau'>('parcours');
  const wave = (value: number) => campuses.filter((campus) => campus.wave === value);

  return (
    <section className="arena-journey">
      <header className="arena-journey-switch" role="tablist">
        {([
          ['parcours', 'Parcours'],
          ['recompenses', 'Récompenses'],
          ['tableau', 'Tableau'],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={panel === id} className={panel === id ? 'is-on' : ''} onClick={() => setPanel(id)}>
            {label}
          </button>
        ))}
      </header>

      {panel === 'parcours' ? (
        <ol className="arena-tree">
          {STEPS.map((step, index) => (
            <li key={step.id}>
              <article>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <p>{step.when}</p>
                  <h2>{step.title}</h2>
                  <p>{step.text}</p>
                  {step.id === 'qualif' ? (
                    <div className="arena-tree-waves">
                      {[1, 2].map((number) => (
                        <div key={number}>
                          <strong>Vague {number}</strong>
                          <ul>
                            {wave(number).map((campus) => (
                              <li key={campus.id}>
                                <ArenaMark
                                  name={campus.name}
                                  acronym={campus.acronym}
                                  logoUrl={campus.logo_url}
                                  color={campusColor(campuses.findIndex((item) => item.id === campus.id))}
                                />
                                {campus.name}
                              </li>
                            ))}
                            {wave(number).length === 0 ? <li>Campus à confirmer</li> : null}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {step.id === 'finales' ? (
                    <ol className="arena-tree-rounds">
                      <li>Round 1 · 10 duels · 20 → 10</li>
                      <li>Ces 10 deviennent les représentants Champions Week</li>
                      <li>Round 2 · 5 duels · 10 → 5</li>
                      <li>Final Five · 15 questions · Top 3</li>
                    </ol>
                  ) : null}
                  {step.id === 'gf' ? (
                    <ol className="arena-tree-rounds">
                      <li>10 duels · 20 → 10</li>
                      <li>5 duels · 10 → 5</li>
                      <li>Final Five · 15 questions · 5 → 3</li>
                      <li>Arena Ultimate · 15 questions · 3 → 1</li>
                    </ol>
                  ) : null}
                </div>
              </article>
            </li>
          ))}
        </ol>
      ) : null}

      {panel === 'recompenses' ? (
        <div className="arena-prizes">
          <p className="arena-kicker">Reward pool cible ≈ 6,5 millions FCFA. Les lots matériels sont annoncés après confirmation des partenaires.</p>
          {ARENA_REWARDS.map((group) => (
            <section key={group.id}>
              <h2>{group.title}</h2>
              <p>{group.note}</p>
              <ul>
                {group.places.map((place) => (
                  <li key={place.place}>
                    <strong>{place.place}</strong>
                    <b>{place.cash}</b>
                    <span>{place.extra}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      {panel === 'tableau' ? <ArenaPedigree /> : null}
    </section>
  );
}
