import { useCallback, useEffect, useRef, useState } from 'react'
import BrandMark from '../BrandMark/BrandMark.jsx'
import PrintShowcase from '../PrintShowcase/PrintShowcase.jsx'
import ServiceIcon from '../ServiceIcon/ServiceIcon.jsx'
import { getCategories, getServices } from '../../utils/api.js'
import './LandingPage.css'

// Liste par défaut : affichée tant que la base n'a pas répondu
// (ou si le serveur est arrêté / la base est vide)
const fallbackServices = [
  {
    number: '01',
    kind: 'print',
    title: 'Services d’impression',
    items: [
      'Impression de documents Word et PDF',
      'Photocopie de documents',
      'Impression en noir et blanc ou en couleur',
      'Impression recto verso',
      'Impression de mémoires et rapports',
      'Impression de cours et supports pédagogiques',
    ],
  },
  {
    number: '02',
    kind: 'finish',
    title: 'Reliure et finition',
    items: [
      'Reliure de mémoires et rapports',
      'Reliure spirale',
      'Plastification de documents',
      'Découpage et finition',
      'Agrafage de documents',
    ],
  },
  {
    number: '03',
    kind: 'design',
    title: 'Conception graphique',
    items: [
      'Cartes de visite',
      'Affiches publicitaires',
      'Flyers et dépliants',
      'Invitations',
      'Brochures',
    ],
  },
  {
    number: '04',
    kind: 'large',
    title: 'Impression grand format',
    items: [
      'Posters',
      'Bâches publicitaires',
      'Panneaux publicitaires',
    ],
  },
  {
    number: '05',
    kind: 'custom',
    title: 'Personnalisation',
    items: [
      'Impression sur T-shirts',
      'Personnalisation de mugs',
      'Impression sur sacs',
      'Cadeaux personnalisés',
      'Autocollants et étiquettes',
    ],
  },
]

const questions = [
  {
    question: 'Quels moyens de paiement acceptez-vous ?',
    answer: 'Les moyens de paiement disponibles sont indiqués au moment de valider votre commande.',
  },
  {
    question: 'Comment demander une impression ou un devis ?',
    answer: 'Décrivez votre besoin dans le formulaire de contact. Pour les impressions de documents, précisez le format, la quantité et les finitions souhaitées.',
  },
  {
    question: 'Puis-je utiliser mon propre design ?',
    answer: 'Oui. Vous pouvez nous transmettre votre fichier ou votre visuel pour vos impressions et vos projets de personnalisation.',
  },
  {
    question: 'Quels formats de fichiers acceptez-vous ?',
    answer: 'Les documents à imprimer peuvent être fournis au format Word ou PDF. Contactez-nous pour les autres types de fichiers.',
  },
  {
    question: 'Proposez-vous la reliure et la plastification ?',
    answer: 'Oui, nous proposons la reliure, la reliure spirale, la plastification, le découpage et l’agrafage de documents.',
  },
]

const features = [
  {
    number: '01',
    title: 'Du document au grand format',
    description: 'Impression de documents, supports pédagogiques, posters et supports publicitaires.',
  },
  {
    number: '02',
    title: 'Finitions selon vos besoins',
    description: 'Reliure, plastification, découpage et agrafage pour finaliser vos documents.',
  },
  {
    number: '03',
    title: 'Création et personnalisation',
    description: 'Cartes de visite, affiches, flyers et objets personnalisés.',
  },
]

const ICON_KINDS = ['print', 'finish', 'design', 'large', 'custom']

// Transforme les catégories + services de la base en cartes pour la page
function buildServiceCards(categories, services) {
  return categories
    .map((category, index) => ({
      number: String(index + 1).padStart(2, '0'),
      kind: ICON_KINDS[index % ICON_KINDS.length],
      title: category.nom, // à vérifier selon le modèle Category.js
      items: services
        .filter((service) => service.categorySlug === category.slug)
        .map((service) => service.nom),
    }))
    .filter((card) => card.items.length > 0)
}

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [serviceCards, setServiceCards] = useState(fallbackServices)

  // Slider des services
  const trackRef = useRef(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  useEffect(() => {
    Promise.all([getCategories(), getServices()])
      .then(([categories, services]) => {
        const cards = buildServiceCards(categories, services)
        if (cards.length > 0) setServiceCards(cards)
      })
      .catch(() => {}) // en cas d'erreur, on garde la liste par défaut
  }, [])

  // Met à jour l'état des flèches selon la position du défilement
  const updateArrows = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    setCanPrev(track.scrollLeft > 4)
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4)
  }, [])

  useEffect(() => {
    updateArrows()
    window.addEventListener('resize', updateArrows)
    return () => window.removeEventListener('resize', updateArrows)
  }, [serviceCards, updateArrows])

  // Fait défiler d'une carte vers la gauche (-1) ou la droite (1)
  function slide(direction) {
    const track = trackRef.current
    if (!track) return
    const card = track.querySelector('.service-card')
    if (!card) return
    const gap = parseFloat(getComputedStyle(track).columnGap) || 24
    track.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: 'smooth' })
  }

  function closeMenu() {
    setMenuOpen(false)
  }

  const showArrows = canPrev || canNext

  return (
    <div className="landing-page">
      <header className="site-header" id="accueil">
        <a className="brand" href="#accueil" onClick={closeMenu} aria-label="Atheer, accueil">
          <BrandMark />
          <span>ATHEER</span>
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span /><span /><span />
        </button>
        <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Navigation principale">
          <a href="#accueil" onClick={closeMenu}>Accueil</a>
          <a href="#services" onClick={closeMenu}>Services</a>
          <a href="#engagement" onClick={closeMenu}>Notre approche</a>
          <a href="#faq" onClick={closeMenu}>FAQs</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <a className="login-link" href="/login">Connexion</a>
        </nav>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <p className="hero-eyebrow">IMPRIMERIE · CRÉATION · PERSONNALISATION</p>
            <h1>Vos idées prennent forme grâce à <em>l’impression.</em></h1>
            <p>
              Documents, reliure, création graphique et impression grand format :
              Atheer vous accompagne dans tous vos projets d’impression.
            </p>
            <div className="hero-actions">
              <a className="primary-button" href="#services">Découvrir nos services <span aria-hidden="true">→</span></a>
              <a className="outline-button" href="#contact">Demander un devis</a>
            </div>
          </div>
          <div className="hero-product">
            <div className="hero-product-frame"><PrintShowcase /></div>
            <span className="hero-product-caption">Impression · finition · création</span>
          </div>
        </section>

        <section className="content-section services-section" id="services">
          <div className="section-title">
            <h2>Nos <span>services</span></h2>
            <p>Une solution adaptée à chaque document, support ou projet créatif.</p>
          </div>
          <div className="service-slider">
            {showArrows && (
              <button
                type="button"
                className="slider-arrow slider-arrow--prev"
                onClick={() => slide(-1)}
                disabled={!canPrev}
                aria-label="Services précédents"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
            <div
              className="service-grid service-track"
              ref={trackRef}
              onScroll={updateArrows}
              tabIndex={0}
              role="region"
              aria-label="Liste des services"
            >
              {serviceCards.map((service) => (
                <article className="service-card" key={service.number}>
                  <div className="service-card-heading">
                    <span className={`service-icon service-icon-${service.kind}`}>
                      <ServiceIcon kind={service.kind} />
                    </span>
                    <span className="service-number">{service.number}</span>
                  </div>
                  <h3>{service.title}</h3>
                  <ul>
                    {service.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                  <a className="service-link" href="#contact">
                    Demander un devis <span aria-hidden="true">→</span>
                  </a>
                </article>
              ))}
            </div>
            {showArrows && (
              <button
                type="button"
                className="slider-arrow slider-arrow--next"
                onClick={() => slide(1)}
                disabled={!canNext}
                aria-label="Services suivants"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
        </section>

        <section className="content-section features-section" id="engagement">
          <div className="section-title">
            <h2>L’impression, <span>de A à Z</span></h2>
            <p>Du document à la création, nous réunissons plusieurs savoir-faire au même endroit.</p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.number}>
                <span className="feature-number">{feature.number}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="content-section faq-section" id="faq">
          <div className="section-title">
            <h2>Questions <span>Fréquentes</span></h2>
            <p>Réponses à vos interrogations courantes</p>
          </div>
          <div className="faq-list">
            {questions.map((item, index) => (
              <details className="faq-item" key={item.question} open={index === 0}>
                <summary><span>{item.question}</span><span className="faq-chevron" aria-hidden="true" /></summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="content-section contact-section" id="contact">
          <div className="section-title">
            <h2>Parlons de <span>votre projet</span></h2>
            <p>Décrivez votre besoin, nous vous répondrons avec les prochaines étapes.</p>
          </div>
          <form className="contact-form" action="mailto:contact@atheer.ma" method="post" encType="text/plain">
            <div className="contact-fields">
              <label>
                <span className="visually-hidden">Nom & prénom</span>
                <input name="name" type="text" placeholder="Nom & Prénom" autoComplete="name" required />
              </label>
              <label>
                <span className="visually-hidden">Adresse e-mail</span>
                <input name="email" type="email" placeholder="Adresse Email" autoComplete="email" required />
              </label>
              <label>
                <span className="visually-hidden">Numéro de téléphone</span>
                <input name="phone" type="tel" placeholder="Numéro de Téléphone" autoComplete="tel" />
              </label>
            </div>
            <label>
              <span className="visually-hidden">Votre message</span>
              <textarea name="message" placeholder="Écrivez Quelques Choses..." required />
            </label>
            <button className="pink-button" type="submit">Envoyer</button>
          </form>
        </section>
      </main>

      <footer className="site-footer">
        <section className="newsletter">
          <h2>Suivez les nouveautés d’Atheer</h2>
          <p>
            Des idées d’impression, de création graphique et de personnalisation
            pour vos prochains projets.
          </p>
          <form className="newsletter-form" action="mailto:contact@atheer.ma" method="post">
            <label className="visually-hidden" htmlFor="newsletter-email">Votre adresse e-mail</label>
            <input id="newsletter-email" name="email" type="email" placeholder="Votre Adresse Email" required />
            <button type="submit">S’abonner</button>
          </form>
        </section>
        <div className="footer-main">
          <div className="footer-about">
            <a href="#accueil" className="footer-logo" aria-label="Atheer, accueil"><BrandMark /></a>
            <p>
              Impression, reliure, conception graphique et personnalisation :
              Atheer donne forme à vos projets.
            </p>
          </div>
          <div className="footer-column">
            <h3>Nos services</h3>
            <a href="#services">Impression de documents</a>
            <a href="#services">Conception graphique</a>
            <a href="#services">Personnalisation</a>
          </div>
          <div className="footer-column">
            <h3>Contactez-nous</h3>
            <a href="mailto:contact@atheer.ma">contact@atheer.ma</a>
            <a href="#contact">Demander un devis</a>
            <a href="tel:+212500000000">+212 500 000 000</a>
          </div>
          <div className="footer-column">
            <h3>Suivez nous</h3>
            <a href="https://www.facebook.com/">f&nbsp; Facebook</a>
            <a href="https://www.instagram.com/">◎&nbsp; Instagram</a>
            <a href="https://www.twitter.com/">♥&nbsp; Twitter</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Copyright © 2025, Tous droits réservés</span>
          <div><a href="#contact">Conditions générales</a><a href="#contact">Politique de confidentialité</a></div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage