import { useEffect, useMemo, useState } from 'react'
import BrandMark from '../BrandMark/BrandMark.jsx'
import {
  cancelCommande,
  createCommande,
  getCategories,
  getMe,
  getMesCommandes,
  getServices,
  logout,
} from '../../utils/api.js'
import './ClientAreaPage.css'

const STATUTS = {
  en_attente: { label: 'En attente', tone: 'warn' },
  en_cours: { label: 'En cours', tone: 'info' },
  terminee: { label: 'Terminée', tone: 'ok' },
  annulee: { label: 'Annulée', tone: 'off' },
}

const money = new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND' })

// Le prix peut arriver sous forme de nombre, de texte ou de { $numberDecimal } (Decimal128)
function toNumber(value) {
  if (value === undefined || value === null || value === '') return null
  const raw = typeof value === 'object' && value.$numberDecimal !== undefined ? value.$numberDecimal : value
  const n = Number(raw)
  return Number.isNaN(n) ? null : n
}

function formatPrice(service) {
  const price = toNumber(service.prixIndicatif)
  if (price === null) return 'Sur devis'
  return `${money.format(price)}${service.unite ? ` / ${service.unite}` : ''}`
}

// Session expirée ou invalide : retour à la page de connexion
function redirectIfUnauthorized(err) {
  if (err.status === 401) {
    logout()
    window.location.replace('/login')
    return true
  }
  return false
}

function ClientAreaPage() {
  const [tab, setTab] = useState('dashboard')
  const [user, setUser] = useState(null)
  const [services, setServices] = useState([])
  const [categories, setCategories] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [categorie, setCategorie] = useState('')
  const [quantities, setQuantities] = useState({})

  const [cart, setCart] = useState([]) // [{ serviceId, quantite }]
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [me, cats, svcs, cmds] = await Promise.all([
          getMe(),
          getCategories(),
          getServices(),
          getMesCommandes(),
        ])
        if (!active) return
        setUser(me)
        setCategories(cats)
        setServices(svcs)
        setOrders(cmds)
      } catch (err) {
        if (!active) return
        if (redirectIfUnauthorized(err)) return
        setError(err.status === 403 ? 'Cet espace est réservé aux comptes clients.' : err.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const servicesById = useMemo(
    () => Object.fromEntries(services.map((s) => [s._id, s])),
    [services],
  )
  const categoryName = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.slug, c.nom])),
    [categories],
  )

  const cartLines = cart
    .map((item) => ({ ...item, service: servicesById[item.serviceId] }))
    .filter((line) => line.service)

  let cartTotal = 0
  let cartHasQuote = false
  for (const line of cartLines) {
    const price = toNumber(line.service.prixIndicatif)
    if (price === null) cartHasQuote = true
    else cartTotal += price * line.quantite
  }
  const cartCount = cartLines.reduce((sum, line) => sum + line.quantite, 0)

  const countByStatut = (statut) => orders.filter((o) => o.statut === statut).length
  const recentOrders = orders.slice(0, 3)

  const query = search.trim().toLowerCase()
  const visibleServices = services.filter(
    (s) =>
      (!categorie || s.categorySlug === categorie) &&
      (!query ||
        s.nom?.toLowerCase().includes(query) ||
        s.description?.toLowerCase().includes(query)),
  )

  function handleLogout() {
    logout()
    window.location.assign('/login')
  }

  function addToCart(service) {
    const wanted = Math.min(10000, Math.max(1, parseInt(quantities[service._id], 10) || 1))
    setError('')
    setCart((prev) => {
      const existing = prev.find((item) => item.serviceId === service._id)
      if (existing) {
        return prev.map((item) =>
          item.serviceId === service._id
            ? { ...item, quantite: Math.min(10000, item.quantite + wanted) }
            : item,
        )
      }
      return [...prev, { serviceId: service._id, quantite: wanted }]
    })
    setQuantities((prev) => ({ ...prev, [service._id]: 1 }))
    setSuccess(`« ${service.nom} » a été ajouté à votre panier.`)
  }

  function changeCartQuantity(serviceId, value) {
    const quantite = Math.min(10000, Math.max(1, parseInt(value, 10) || 1))
    setCart((prev) => prev.map((item) => (item.serviceId === serviceId ? { ...item, quantite } : item)))
  }

  function removeFromCart(serviceId) {
    setCart((prev) => prev.filter((item) => item.serviceId !== serviceId))
  }

  async function handleOrder() {
    if (cartLines.length === 0) return
    setError('')
    setSuccess('')
    setSending(true)
    try {
      const created = await createCommande({
        lignes: cartLines.map((line) => ({ serviceId: line.serviceId, quantite: line.quantite })),
        note: note.trim(),
      })
      setOrders((prev) => [created, ...prev])
      setCart([])
      setNote('')
      setSuccess(`Votre commande ${created.numero} a bien été enregistrée.`)
      setTab('commandes')
    } catch (err) {
      if (!redirectIfUnauthorized(err)) setError(err.message)
    } finally {
      setSending(false)
    }
  }

  async function handleCancel(order) {
    if (!window.confirm(`Annuler la commande ${order.numero} ?`)) return
    setError('')
    setSuccess('')
    try {
      const updated = await cancelCommande(order._id)
      setOrders((prev) => prev.map((o) => (o._id === order._id ? updated : o)))
      setSuccess(`La commande ${order.numero} a été annulée.`)
    } catch (err) {
      if (!redirectIfUnauthorized(err)) setError(err.message)
    }
  }

  function changeTab(next) {
    setTab(next)
    setError('')
    setSuccess('')
  }

  return (
    <div className="espace-shell">
      <header className="espace-header">
        <a className="espace-brand" href="/" aria-label="Atheer, accueil">
          <BrandMark />
          <span>ATHEER</span>
        </a>
        <div className="espace-user">
          <a className="espace-home-link" href="/">Accueil</a>
          <span className="espace-hello">
            Bonjour{user?.nom ? <> <strong>{user.nom}</strong></> : ''}
          </span>
          <button type="button" className="espace-btn espace-btn--light" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </header>

      <nav className="espace-tabs" aria-label="Espace client">
        <button
          type="button"
          className={`espace-tab${tab === 'dashboard' ? ' active' : ''}`}
          onClick={() => changeTab('dashboard')}
        >
          Tableau de bord
        </button>
        <button
          type="button"
          className={`espace-tab${tab === 'catalogue' ? ' active' : ''}`}
          onClick={() => changeTab('catalogue')}
        >
          Services
        </button>
        <button
          type="button"
          className={`espace-tab${tab === 'panier' ? ' active' : ''}`}
          onClick={() => changeTab('panier')}
        >
          Mon panier
          {cartCount > 0 && <span className="espace-tab-badge">{cartCount}</span>}
        </button>
        <button
          type="button"
          className={`espace-tab${tab === 'commandes' ? ' active' : ''}`}
          onClick={() => changeTab('commandes')}
        >
          Mes commandes
          {orders.length > 0 && <span className="espace-tab-badge">{orders.length}</span>}
        </button>
      </nav>

      <main className="espace-main">
        {error && (
          <div className="espace-alert espace-alert--error" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="espace-alert espace-alert--success" role="status">
            {success}
          </div>
        )}

        {loading && <p className="espace-empty">Chargement…</p>}

        {!loading && tab === 'dashboard' && (
          <section>
            <div className="espace-title">
              <h1>Bonjour{user?.nom ? <> <span>{user.nom}</span></> : ''} !</h1>
              <p>Voici un aperçu de votre espace Atheer.</p>
            </div>

            <div className="espace-stats">
              <div className="espace-stat">
                <span>En attente</span>
                <strong>{countByStatut('en_attente')}</strong>
              </div>
              <div className="espace-stat">
                <span>En cours</span>
                <strong>{countByStatut('en_cours')}</strong>
              </div>
              <div className="espace-stat">
                <span>Terminées</span>
                <strong>{countByStatut('terminee')}</strong>
              </div>
              <div className="espace-stat">
                <span>Dans le panier</span>
                <strong>{cartCount}</strong>
              </div>
            </div>

            <div className="espace-quick">
              <button type="button" className="espace-btn espace-btn--primary" onClick={() => changeTab('catalogue')}>
                Choisir un service
              </button>
              <button type="button" className="espace-btn espace-btn--outline" onClick={() => changeTab('panier')}>
                Voir mon panier
              </button>
              <a className="espace-btn espace-btn--outline" href="/">Retour à l’accueil</a>
            </div>

            <div className="espace-panel">
              <div className="espace-recent-head">
                <h2>Dernières commandes</h2>
                {orders.length > 0 && (
                  <button type="button" className="espace-link-btn" onClick={() => changeTab('commandes')}>
                    Voir tout →
                  </button>
                )}
              </div>
              {recentOrders.length === 0 ? (
                <p className="espace-hint">Vous n’avez pas encore de commande.</p>
              ) : (
                <ul className="espace-recent">
                  {recentOrders.map((order) => {
                    const statut = STATUTS[order.statut] || { label: order.statut, tone: 'off' }
                    return (
                      <li key={order._id}>
                        <div>
                          <strong>{order.numero}</strong>
                          <span>
                            {new Date(order.createdAt).toLocaleDateString('fr-FR', { dateStyle: 'medium' })}
                          </span>
                        </div>
                        <span className={`espace-badge espace-badge--${statut.tone}`}>{statut.label}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
        )}

        {!loading && tab === 'catalogue' && (
          <section>
            <div className="espace-title">
              <h1>Choisissez vos <span>services</span></h1>
              <p>Ajoutez les services souhaités à votre panier, puis validez votre commande.</p>
            </div>

            <div className="espace-toolbar">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un service…"
                aria-label="Rechercher un service"
              />
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                aria-label="Filtrer par catégorie"
              >
                <option value="">Toutes les catégories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.nom}</option>
                ))}
              </select>
            </div>

            {visibleServices.length === 0 ? (
              <p className="espace-empty">Aucun service trouvé.</p>
            ) : (
              <div className="espace-grid">
                {visibleServices.map((service) => (
                  <article className="espace-card" key={service._id}>
                    {service.imageUrl && (
                      <img className="espace-card-img" src={service.imageUrl} alt="" loading="lazy" />
                    )}
                    <span className="espace-chip">
                      {categoryName[service.categorySlug] || service.categorySlug}
                    </span>
                    <h3>{service.nom}</h3>
                    {service.description && <p className="espace-card-desc">{service.description}</p>}
                    <p className="espace-price">{formatPrice(service)}</p>
                    <div className="espace-card-actions">
                      <label className="espace-qty">
                        <span>Quantité</span>
                        <input
                          type="number"
                          min="1"
                          max="10000"
                          value={quantities[service._id] ?? 1}
                          onChange={(e) =>
                            setQuantities((prev) => ({ ...prev, [service._id]: e.target.value }))
                          }
                        />
                      </label>
                      <button
                        type="button"
                        className="espace-btn espace-btn--primary"
                        onClick={() => addToCart(service)}
                      >
                        Ajouter au panier
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {!loading && tab === 'panier' && (
          <section>
            <div className="espace-title">
              <h1>Mon <span>panier</span></h1>
              <p>Vérifiez vos services avant de valider la commande.</p>
            </div>

            {cartLines.length === 0 ? (
              <div className="espace-empty">
                <p>Votre panier est vide.</p>
                <button type="button" className="espace-btn espace-btn--primary" onClick={() => changeTab('catalogue')}>
                  Voir les services
                </button>
              </div>
            ) : (
              <div className="espace-panel">
                <div className="espace-table-wrap">
                  <table className="espace-table">
                    <thead>
                      <tr>
                        <th>Service</th>
                        <th>Prix unitaire</th>
                        <th>Quantité</th>
                        <th>Sous-total</th>
                        <th><span className="espace-sr">Retirer</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {cartLines.map((line) => {
                        const price = toNumber(line.service.prixIndicatif)
                        return (
                          <tr key={line.serviceId}>
                            <td><strong>{line.service.nom}</strong></td>
                            <td>{formatPrice(line.service)}</td>
                            <td>
                              <input
                                className="espace-qty-input"
                                type="number"
                                min="1"
                                max="10000"
                                value={line.quantite}
                                onChange={(e) => changeCartQuantity(line.serviceId, e.target.value)}
                                aria-label={`Quantité pour ${line.service.nom}`}
                              />
                            </td>
                            <td>{price === null ? 'Sur devis' : money.format(price * line.quantite)}</td>
                            <td>
                              <button
                                type="button"
                                className="espace-btn espace-btn--danger espace-btn--sm"
                                onClick={() => removeFromCart(line.serviceId)}
                              >
                                Retirer
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                <label className="espace-note">
                  <span>Précisions pour l’imprimerie (format, finitions, délai…)</span>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ex. 3 exemplaires reliés, à récupérer vendredi."
                  />
                </label>

                <div className="espace-summary">
                  <div>
                    <p className="espace-total">
                      Total indicatif : <strong>{money.format(cartTotal)}</strong>
                      {cartHasQuote && ' + services sur devis'}
                    </p>
                    <p className="espace-hint">
                      Le montant est indicatif : l’imprimerie confirmera le prix final.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="espace-btn espace-btn--primary"
                    onClick={handleOrder}
                    disabled={sending}
                  >
                    {sending ? 'Envoi…' : 'Valider la commande'}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {!loading && tab === 'commandes' && (
          <section>
            <div className="espace-title">
              <h1>Mes <span>commandes</span></h1>
              <p>Suivez l’état de vos commandes.</p>
            </div>

            {orders.length === 0 ? (
              <div className="espace-empty">
                <p>Vous n’avez pas encore de commande.</p>
                <button type="button" className="espace-btn espace-btn--primary" onClick={() => changeTab('catalogue')}>
                  Choisir un service
                </button>
              </div>
            ) : (
              <div className="espace-orders">
                {orders.map((order) => {
                  const statut = STATUTS[order.statut] || { label: order.statut, tone: 'off' }
                  return (
                    <article className="espace-order" key={order._id}>
                      <header className="espace-order-head">
                        <div>
                          <strong>{order.numero}</strong>
                          <span>
                            {new Date(order.createdAt).toLocaleString('fr-FR', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>
                        <span className={`espace-badge espace-badge--${statut.tone}`}>{statut.label}</span>
                      </header>

                      <ul className="espace-order-lines">
                        {order.lignes.map((ligne, index) => (
                          <li key={index}>
                            <span>{ligne.quantite} × {ligne.nom}</span>
                            <span>
                              {ligne.prixUnitaire != null
                                ? money.format(ligne.prixUnitaire * ligne.quantite)
                                : 'Sur devis'}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {order.note && <p className="espace-order-note">Note : {order.note}</p>}

                      <footer className="espace-order-foot">
                        <span>
                          Total indicatif : <strong>{money.format(order.total)}</strong>
                          {order.devis && ' + services sur devis'}
                        </span>
                        {order.statut === 'en_attente' && (
                          <button
                            type="button"
                            className="espace-btn espace-btn--danger espace-btn--sm"
                            onClick={() => handleCancel(order)}
                          >
                            Annuler la commande
                          </button>
                        )}
                      </footer>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default ClientAreaPage