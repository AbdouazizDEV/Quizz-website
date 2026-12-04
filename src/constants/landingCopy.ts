export type LandingLang = 'fr' | 'en';

export const LANDING_CATEGORIES = [
  {
    key: 'general',
    icon: 'general',
    title: 'Culture générale',
    description: 'Des connaissances variées et le plaisir de faire des liens entre les sujets.',
  },
  {
    key: 'history',
    icon: 'history',
    title: 'Histoire & Société',
    description: 'Des événements, des idées et des repères pour explorer les sociétés.',
  },
  {
    key: 'geography',
    icon: 'geography',
    title: 'Géographie',
    description: 'Des océans, des territoires et des lieux pour élargir tes horizons.',
  },
  {
    key: 'science',
    icon: 'science',
    title: 'Sciences & Technologie',
    description: 'Du vivant aux inventions, découvre comment fonctionne le monde.',
  },
  {
    key: 'sport',
    icon: 'sport',
    title: 'Sport',
    description: 'Des disciplines, des règles et des moments qui font vibrer le jeu.',
  },
  {
    key: 'entertainment',
    icon: 'entertainment',
    title: 'Divertissement',
    description: 'Cinéma, musique et créations : explore les univers qui te parlent.',
  },
  {
    key: 'business',
    icon: 'business',
    title: 'Business & Vie pratique',
    description: 'Des notions utiles pour comprendre les organisations et la vie quotidienne.',
  },
] as const;

export const LANDING_COPY = {
  fr: {
    nav: {
      how: 'Comment jouer',
      themes: 'Les quiz',
      challenges: 'Challenges',
      partners: 'Partenaires',
      contact: 'Contact',
      try: 'Essayer un quiz',
      login: 'Se connecter',
    },
    hero: {
      eyebrow: 'Quiz et culture générale',
      titleLine1: 'Le savoir qui',
      titleLine2Before: 'marque',
      titleAccent: 'des points.',
      lead:
        'Explore des quiz variés, relève des défis et teste tes connaissances. Chaque partie est une occasion de découvrir quelque chose et de progresser.',
      cta: 'Essayer un quiz',
      secondary: 'Découvrir comment jouer',
      tryHint: '5 questions Express · sans compte',
      pills: ['Des thèmes variés', 'Des défis à relever', 'Le plaisir de progresser'],
      previewLabel: 'Question d’exemple',
      previewCategory: 'Géographie',
      previewQuestion: 'Quel est le plus vaste océan ?',
      options: [
        { letter: 'A', label: 'Atlantique', correct: false },
        { letter: 'B', label: 'Indien', correct: false },
        { letter: 'C', label: 'Pacifique', correct: true },
        { letter: 'D', label: 'Arctique', correct: false },
      ],
      previewCaption: 'Une question. Une nouvelle découverte.',
      floating: 'À toi de jouer.',
    },
    how: {
      eyebrow: 'Comment jouer',
      titleLine1: 'Quelques étapes',
      titleLine2: 'pour te lancer',
      aside: 'Un thème, quelques questions, et le plaisir de voir ce que tu sais déjà.',
      steps: [
        {
          symbol: '⌘',
          title: 'Choisis un thème',
          text: 'Suis ta curiosité parmi les sujets proposés.',
        },
        {
          symbol: '?',
          title: 'Réponds aux questions',
          text: 'Lis les propositions et choisis ta réponse dans le temps disponible.',
        },
        {
          symbol: '✓',
          title: 'Découvre ton résultat',
          text: 'Retrouve ton score et les explications accessibles selon les règles du format joué.',
        },
        {
          symbol: '+',
          title: 'Relève un défi',
          text: 'Explore les challenges proposés et leurs règles.',
        },
      ],
    },
    themes: {
      eyebrow: 'Sept catégories à explorer',
      title: 'Explore les quiz',
      lead: 'Des sujets familiers aux découvertes inattendues, choisis ce qui t’intéresse.',
    },
    challenge: {
      eyebrow: 'Challenges et récompenses',
      titleLine1: 'Un défi à relever.',
      titleLine2: 'Une envie d’aller plus loin.',
      lead:
        'Teste tes connaissances autour des challenges proposés. Certains prévoient des récompenses : chaque challenge précise ses dates, ses conditions et les règles à respecter.',
      cta: 'Comprendre les règles',
      cardLabel: 'Avant de participer',
      cardTitleLine1: 'Le jeu commence',
      cardTitleLine2: 'par des règles claires.',
      checks: [
        'Vérifie les dates et les conditions',
        'Découvre le format et le classement',
        'Consulte les récompenses annoncées',
      ],
      rulesBody:
        'Chaque challenge Quizz+ indique ses dates, son format, son classement et ses éventuelles récompenses. Lis le règlement avant de participer.',
    },
    why: {
      eyebrow: 'Pourquoi Quizz+',
      titleLine1: 'Jouer, découvrir,',
      titleLine2: 'et avoir envie',
      titleLine3: 'de recommencer.',
      lead: 'Le quiz réunit le plaisir du jeu, la curiosité et le goût du défi.',
      items: [
        {
          icon: '◉',
          title: 'Ta curiosité donne le rythme',
          text: 'Choisis les sujets qui te parlent, puis ouvre la porte à de nouveaux thèmes.',
        },
        {
          icon: '✧',
          title: 'Chaque partie fait découvrir',
          text: 'Une bonne réponse ou une surprise : il y a toujours quelque chose à retenir.',
        },
        {
          icon: '+',
          title: 'Le défi se partage',
          text: 'Retrouve le plaisir de jouer autour des formats et challenges disponibles.',
        },
      ],
    },
    partners: {
      eyebrow: 'Avec les partenaires',
      titleLine1: 'Créons une expérience',
      titleLine2: 'qui rassemble.',
      lead: 'Un challenge, une animation ou un projet de partenariat avec Quizz+ ? Échangeons sur votre idée.',
      cta: 'Parlons de votre projet',
      aside: 'Pour un campus, une équipe ou un événement.',
    },
    faq: {
      eyebrow: 'Questions fréquentes',
      titleLine1: 'Quelques réponses',
      titleLine2: 'avant de jouer.',
      items: [
        {
          q: 'Comment commencer ?',
          a: 'Crée ton compte depuis le parcours disponible, choisis un quiz et consulte ses règles avant de jouer.',
        },
        {
          q: 'Faut-il participer à un challenge pour jouer ?',
          a: 'Les quiz et les challenges sont des formats distincts. Explore les quiz disponibles et consulte les conditions propres aux challenges qui t’intéressent.',
        },
        {
          q: 'Comment connaître les récompenses ?',
          a: 'Les récompenses et leurs modalités sont précisées dans le règlement du challenge concerné. Consulte les dates, les conditions de participation et les critères de classement avant de jouer.',
        },
        {
          q: 'Quand voir les réponses ?',
          a: 'Le moment d’accès aux explications dépend du format. En compétition, certaines réponses restent masquées jusqu’à la clôture autorisée.',
        },
        {
          q: 'Peut-on proposer un challenge ou un partenariat ?',
          a: 'Oui. Présente ton idée à l’équipe pour discuter du public, du format et des conditions de réalisation.',
        },
      ],
    },
    contact: {
      title: 'Et si on échangeait ?',
      lead: 'Une question, une idée de quiz ou un projet de challenge ? Prends contact avec l’équipe Quizz+.',
      cta: 'Contacter l’équipe',
    },
    footer: {
      tagline: 'Joue. Découvre. Progresse.',
      privacy: 'Confidentialité',
      terms: 'Conditions',
      rights: 'Tous droits réservés.',
    },
  },
} as const;

export const CONTACT_EMAIL = 'contact@quizzp.com';
