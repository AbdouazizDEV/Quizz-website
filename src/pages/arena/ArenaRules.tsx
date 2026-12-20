import { useEffect, useRef } from 'react';
import { ARENA_REWARDS } from './arenaVisuals';

const ARTICLES = [
  {
    title: 'Une édition, un campus',
    text: 'Chaque édition Arena a une date de début et une date de fin. Le parcours, les missions et le classement ne s’ouvrent qu’après ton inscription, et seulement pendant cette fenêtre. Tu choisis un seul campus pour l’édition.',
  },
  {
    title: 'Preuve étudiante',
    text: 'L’inscription se confirme avec ton numéro étudiant, par exemple 20220AYK4. Aucun document n’est à envoyer. Le numéro compte de 6 à 32 caractères.',
  },
  {
    title: 'Qualifications',
    text: 'Chaque campus joue une seule vague. Sur cinq jours, cinq missions de dix questions. Les créneaux, l’heure de fermeture et l’heure limite de recours sont ceux de l’édition.',
  },
  {
    title: 'Top 20',
    text: 'Le classement du campus est publié automatiquement. Il reste provisoire jusqu’à l’heure limite de recours, puis il devient définitif. Les 20 premiers du campus poursuivent vers la finale.',
  },
  {
    title: 'Finales',
    text: 'La finale de campus enchaîne 20 vers 10, 10 vers 5, puis le Final Five de 15 questions pour le podium. La Champions Week réunit les représentants. L’annonce nationale désigne les 20 finalistes. La Grande Finale va de 20 à 10, de 10 à 5, puis le Final Five et l’Arena Ultimate, 15 questions chacun, jusqu’au champion.',
  },
  {
    title: 'Jeu équitable',
    text: 'Un joueur, un compte, un campus. Les partenaires et les sponsors ne modifient aucun score. Les heures et les dates affichées pour l’édition font foi.',
  },
] as const;

export function ArenaRules({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="arena-rules"
      aria-labelledby="arena-rules-title"
      onClose={onClose}
      onClick={(event) => {
        const rect = dialogRef.current?.getBoundingClientRect();
        if (!rect) return;
        const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
        if (!inside) onClose();
      }}
    >
      <header className="arena-rules-head">
        <p>Quizz+ Arena</p>
        <h2 id="arena-rules-title">Règlement</h2>
        <button type="button" className="arena-rules-close" onClick={onClose} aria-label="Fermer le règlement">
          ×
        </button>
      </header>
      <div className="arena-rules-body">
        <p className="arena-rules-lead">
          Lis ces règles avant de confirmer ton inscription. Elles décrivent comment une édition se joue, du campus jusqu’au champion.
        </p>
        <ol>
          {ARTICLES.map((article, index) => (
            <li key={article.title}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{article.title}</h3>
                <p>{article.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <section className="arena-rules-prizes">
          <h3>Récompenses annoncées</h3>
          <p>Les montants ci-dessous sont ceux publiés pour la compétition. Le calendrier précis est celui de l’édition à laquelle tu t’inscris.</p>
          {ARENA_REWARDS.map((reward) => (
            <article key={reward.id}>
              <strong>{reward.title}</strong>
              <span>{reward.note}</span>
              <ul>
                {reward.places.map((place) => (
                  <li key={place.place}>
                    <b>{place.place}</b>
                    <em>{place.cash}</em>
                    <small>{place.extra}</small>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </div>
      <footer className="arena-rules-foot">
        <button type="button" className="studio-btn" onClick={onClose}>J’ai lu le règlement</button>
      </footer>
    </dialog>
  );
}
