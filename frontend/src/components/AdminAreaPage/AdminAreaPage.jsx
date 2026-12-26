import { useEffect, useState } from 'react'
import BrandMark from '../BrandMark/BrandMark.jsx'
import {
  createAdminService,
  deleteAdminService,
  getAdminServices,
  getCategories,
  logout,
  updateAdminCategory,
  updateAdminService,
} from '../../utils/api.js'
import './AdminAreaPage.css'

const EMPTY_FORM = {
  nom: '',
  categorySlug: '',
  newCategoryName: '',
  description: '',
  imageUrl: '',
  pricingMode: 'fixed',
  prixIndicatif: '',
  devise: 'TND',
  unite: '',
  actif: true,
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Tableau de bord' },
  { id: 'services', label: 'Services' },
  { id: 'clients', label: 'Clients' },
  { id: 'orders', label: 'Commandes', badge: '3' },
  { id: 'payments', label: 'Paiements' },
  { id: 'profile', label: 'Profil' },
]

const RECENT_ORDERS = [
  { id: '#CMD-2026-1048', client: 'Amina Ben Ali', date: '14/12/2026 10:45', status: 'En attente', tone: 'warn' },
  { id: '#CMD-2026-1047', client: 'Mohamed Trabelsi', date: '14/12/2026 09:32', status: 'En cours', tone: 'info' },
  { id: '#CMD-2026-1046', client: 'Sarra Zghal', date: '13/12/2026 18:20', status: 'Terminée', tone: 'ok' },
]

const TOP_SERVICES = [
  { name: 'Impression A4', pct: 42 },
  { name: 'Personnalisation Mug', pct: 35 },
  { name: 'Design Graphique', pct: 23 },
]

function AdminAreaPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [services, setServices] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [servicesData, categoriesData] = await Promise.all([
        getAdminServices(),
        getCategories(),
      ])
      setServices(servicesData)
      setCategories(categoriesData)
      if (!form.categorySlug) {
        setForm((prev) => ({
          ...prev,
          categorySlug: categoriesData.length > 0 ? categoriesData[0].slug : '__new__',
        }))
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        logout()
        window.location.replace('/admin/login')
        return
      }
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  function handleLogout() {
    logout()
    window.location.assign('/admin/login')
  }

  function startEdit(service) {
    setEditingId(service._id)
    setSuccess('')
    setError('')
    const hasPrice = service.prixIndicatif !== undefined && service.prixIndicatif !== null
    setForm({
      nom: service.nom || '',
      categorySlug: service.categorySlug || (categories[0]?.slug ?? ''),
      newCategoryName: '',
      description: service.description || '',
      imageUrl: service.imageUrl || '',
      pricingMode: hasPrice ? 'fixed' : 'quote',
      prixIndicatif: hasPrice ? String(service.prixIndicatif) : '',
      devise: 'TND',
      unite: service.unite || '',
      actif: service.actif !== false,
    })
    setActiveTab('services')
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, imageUrl: reader.result }))
      }
    }
    reader.readAsDataURL(file)
  }

  function cancelEdit() {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      categorySlug: categories[0]?.slug ?? '',
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.nom.trim() || (!form.categorySlug && !form.newCategoryName.trim()) || !form.description.trim()) {
      setError('Le nom, la catégorie et la description sont obligatoires.')
      return
    }

    setSaving(true)
    try {
      const isNewCat = form.categorySlug === '__new__'
      const payload = {
        nom: form.nom.trim(),
        categorySlug: isNewCat ? '' : form.categorySlug,
        newCategoryName: isNewCat ? form.newCategoryName.trim() : '',
        description: form.description.trim(),
        imageUrl: form.imageUrl,
        unite: form.pricingMode === 'fixed' ? form.unite.trim() : '',
        prixIndicatif:
          form.pricingMode === 'fixed' && form.prixIndicatif !== ''
            ? Number(form.prixIndicatif)
            : null,
        actif: form.actif,
      }

      if (editingId) {
        const updated = await updateAdminService(editingId, payload)
        setServices((prev) => prev.map((s) => (s._id === editingId ? updated : s)))
        if (isNewCat) setCategories(await getCategories())
        setSuccess('Service modifié et synchronisé avec la page Home.')
        cancelEdit()
      } else {
        const created = await createAdminService(payload)
        setServices((prev) => [...prev, created])
        if (isNewCat) setCategories(await getCategories())
        setSuccess('Service ajouté et synchronisé avec la page Home.')
        setForm({
          ...EMPTY_FORM,
          categorySlug: created.categorySlug || form.categorySlug,
        })
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        logout()
        window.location.replace('/admin/login')
        return
      }
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(service) {
    if (!window.confirm(`Supprimer le service « ${service.nom} » ?`)) return
    setError('')
    setSuccess('')
    try {
      await deleteAdminService(service._id)
      setServices((prev) => prev.filter((s) => s._id !== service._id))
      if (editingId === service._id) cancelEdit()
      setSuccess('Service supprimé et retiré de la page Home.')
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        logout()
        window.location.replace('/admin/login')
        return
      }
      setError(err.message)
    }
  }

  async function handleEditCategory(cat) {
    const nextName = window.prompt('Nouveau nom de la catégorie :', cat.nom)
    if (!nextName || !nextName.trim() || nextName.trim() === cat.nom) return
    setError('')
    setSuccess('')
    try {
      const updated = await updateAdminCategory(cat.slug, nextName.trim())
      setCategories((prev) => prev.map((c) => (c.slug === cat.slug ? updated : c)))
      setSuccess('Catégorie modifiée et synchronisée avec la page Home.')
    } catch (err) {
      setError(err.message)
    }
  }

  const categoryNameBySlug = Object.fromEntries(categories.map((c) => [c.slug, c.nom]))
  const query = search.trim().toLowerCase()
  const filteredServices = query
    ? services.filter(
      (s) =>
        s.nom?.toLowerCase().includes(query) ||
        (categoryNameBySlug[s.categorySlug] || s.categorySlug || '')
          .toLowerCase()
          .includes(query),
    )
    : services

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${sidebarOpen ? ' open' : ''}`}>
        <a className="admin-sidebar-brand" href="/">
          <BrandMark />
          <div className="admin-sidebar-brand-text">
            <strong>Espace Admin</strong>
            <span>Gérez votre plateforme</span>
          </div>
        </a>

        <nav className="admin-sidebar-nav" aria-label="Menu administrateur">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-item${activeTab === item.id ? ' active' : ''}`}
              onClick={() => {
                setActiveTab(item.id)
                setSidebarOpen(false)
              }}
            >
              <span className="admin-nav-label">
                {item.id === 'notifications' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                )}
                {item.label}
              </span>
              {item.badge && <span className="admin-nav-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button type="button" className="admin-logout-btn" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-toggle"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Ouvrir le menu"
            >
              Menu
            </button>
            <input
              type="search"
              className="admin-topbar-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un service..."
              aria-label="Rechercher"
            />
          </div>

        </header>

        <main className="admin-content">
          {error && (
            <div className="admin-alert admin-alert-error" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="admin-alert admin-alert-success" role="status">
              {success}
            </div>
          )}

          {activeTab === 'overview' && (
            <>
              <div className="admin-greeting">
                <div>
                  <h1>
                    Bonjour <span>Administrateur</span> !
                  </h1>
                  <p>Voici un aperçu général de votre plateforme.</p>
                </div>
                <span className="admin-date-pill">
                  Aujourd’hui : {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>

              <section className="admin-kpi-grid" aria-label="Indicateurs clés">
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Total des clients</span>
                  <div className="admin-kpi-row">
                    <span className="admin-kpi-value">245</span>
                    <span className="admin-kpi-trend">+12%</span>
                  </div>
                </div>
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Total des commandes</span>
                  <div className="admin-kpi-row">
                    <span className="admin-kpi-value">320</span>
                    <span className="admin-kpi-trend">+8%</span>
                  </div>
                </div>
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Commandes en attente</span>
                  <div className="admin-kpi-row">
                    <span className="admin-kpi-value">45</span>
                    <span className="admin-kpi-trend">+5%</span>
                  </div>
                </div>
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Total des services</span>
                  <div className="admin-kpi-row">
                    <span className="admin-kpi-value">{services.length}</span>
                    <span className="admin-kpi-trend">En ligne</span>
                  </div>
                </div>
              </section>

              <section className="admin-charts-grid">
                <div className="admin-card">
                  <div className="admin-card-header">
                    <h2>Activité récente</h2>
                    <span className="admin-date-pill">7 derniers jours</span>
                  </div>
                  <svg className="admin-chart-svg" viewBox="0 0 500 170" aria-label="Activité récente">
                    <defs>
                      <linearGradient id="atheerArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ed287b" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#ed287b" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 20 120 Q 85 100 150 65 T 280 95 T 410 70 L 480 35 L 480 150 L 20 150 Z"
                      fill="url(#atheerArea)"
                    />
                    <path
                      d="M 20 120 Q 85 100 150 65 T 280 95 T 410 70 L 480 35"
                      fill="none"
                      stroke="#ed287b"
                      strokeWidth="3"
                    />
                    {[
                      [20, 120, 'Lun'],
                      [96, 98, 'Mar'],
                      [172, 65, 'Mer'],
                      [248, 88, 'Jeu'],
                      [324, 95, 'Ven'],
                      [400, 72, 'Sam'],
                      [480, 35, 'Dim'],
                    ].map(([cx, cy, day]) => (
                      <g key={day}>
                        <circle cx={cx} cy={cy} r="4.5" fill="#ed287b" stroke="#fff" strokeWidth="2" />
                        <text x={cx} y="165" textAnchor="middle" fontSize="11" fill="#6b6b6b">
                          {day}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                <div className="admin-card">
                  <div className="admin-card-header">
                    <h2>Répartition</h2>
                  </div>
                  <div className="admin-donut-wrap">
                    <svg width="140" height="140" viewBox="0 0 140 140" aria-label="Répartition des commandes">
                      <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f1f1" strokeWidth="18" />
                      <circle cx="70" cy="70" r="52" fill="none" stroke="#ed287b" strokeWidth="18" strokeDasharray="144 327" strokeDashoffset="0" transform="rotate(-90 70 70)" />
                      <circle cx="70" cy="70" r="52" fill="none" stroke="#7c3aed" strokeWidth="18" strokeDasharray="118 327" strokeDashoffset="-144" transform="rotate(-90 70 70)" />
                      <circle cx="70" cy="70" r="52" fill="none" stroke="#f472b6" strokeWidth="18" strokeDasharray="46 327" strokeDashoffset="-262" transform="rotate(-90 70 70)" />
                      <text x="70" y="67" textAnchor="middle" fontSize="18" fontWeight="700" fill="#161616">
                        320
                      </text>
                      <text x="70" y="84" textAnchor="middle" fontSize="10" fill="#6b6b6b">
                        Commandes
                      </text>
                    </svg>
                    <ul className="admin-donut-legend">
                      <li><span className="admin-dot" style={{ background: '#ed287b' }} /> En attente <strong>14%</strong></li>
                      <li><span className="admin-dot" style={{ background: '#7c3aed' }} /> En cours <strong>36%</strong></li>
                      <li><span className="admin-dot" style={{ background: '#f472b6' }} /> Terminées <strong>44%</strong></li>
                      <li><span className="admin-dot" style={{ background: '#d4d4d4' }} /> Annulées <strong>6%</strong></li>
                    </ul>
                  </div>
                </div>
              </section>

              <section className="admin-bottom-grid">
                <div className="admin-card">
                  <div className="admin-card-header">
                    <h2>Dernières commandes</h2>
                    <button type="button" className="admin-link-btn" onClick={() => setActiveTab('orders')}>
                      Voir tout →
                    </button>
                  </div>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>N° Commande</th>
                          <th>Client</th>
                          <th>Date</th>
                          <th>Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {RECENT_ORDERS.map((order) => (
                          <tr key={order.id}>
                            <td><strong>{order.id}</strong></td>
                            <td>{order.client}</td>
                            <td>{order.date}</td>
                            <td>
                              <span className={`admin-badge admin-badge-${order.tone}`}>
                                {order.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="admin-card">
                  <div className="admin-card-header">
                    <h2>Services les plus demandés</h2>
                    <button type="button" className="admin-link-btn" onClick={() => setActiveTab('services')}>
                      Gérer →
                    </button>
                  </div>
                  <div className="admin-progress-list">
                    {TOP_SERVICES.map((item) => (
                      <div key={item.name}>
                        <div className="admin-progress-item-head">
                          <span>{item.name}</span>
                          <span>{item.pct}%</span>
                        </div>
                        <div className="admin-progress-track">
                          <div className="admin-progress-fill" style={{ width: `${item.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'services' && (
            <>
              <div className="admin-greeting">
                <div>
                  <h1>
                    Gestion des <span>services</span>
                  </h1>
                  <p>Ajoutez, modifiez ou supprimez les services affichés sur la page Home.</p>
                </div>
              </div>

              <div className="admin-crud-grid">
                <section className="admin-card">
                  <div className="admin-card-header">
                    <h2>{editingId ? 'Modifier un service' : 'Ajouter un service'}</h2>
                  </div>
                  <form className="admin-form" onSubmit={handleSubmit}>
                    <div className="admin-form-sections-grid">
                      <div className="admin-form-section">
                        <div className="admin-form-section-title">1. Informations générales</div>
                        <label>
                          <span>Nom du service *</span>
                          <input
                            type="text"
                            value={form.nom}
                            onChange={(e) => setForm({ ...form, nom: e.target.value })}
                            placeholder="Ex. Impression A4 couleur"
                            required
                          />
                        </label>

                        {form.categorySlug === '__new__' && (
                          <label>
                            <span>Nouvelle catégorie *</span>
                            <input
                              type="text"
                              value={form.newCategoryName}
                              onChange={(e) => setForm({ ...form, newCategoryName: e.target.value })}
                              placeholder="Nom de la nouvelle catégorie"
                              required
                            />
                          </label>
                        )}

                        <label>
                          <span>Description *</span>
                          <textarea
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Détails du service..."
                            required
                          />
                        </label>
                      </div>

                      <div className="admin-form-section">
                        <div className="admin-form-section-title">2. Présentation</div>
                        <div className="admin-upload-box">
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageChange}
                            aria-label="Importer une image"
                          />
                          <span className="admin-upload-title">Importer une image</span>
                          <span className="admin-upload-hint">Formats acceptés : JPG, PNG ou WEBP</span>
                        </div>
                        {form.imageUrl && (
                          <div className="admin-image-preview">
                            <img src={form.imageUrl} alt="Aperçu du service" />
                            <button
                              type="button"
                              className="admin-btn admin-btn-sm"
                              onClick={() => setForm({ ...form, imageUrl: '' })}
                            >
                              Retirer
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="admin-form-section">
                        <div className="admin-form-section-title">3. Tarification</div>
                        <label>
                          <span>Mode de tarification *</span>
                          <div className="admin-segmented" role="group" aria-label="Mode de tarification">
                            <button
                              type="button"
                              className={`admin-segmented-btn${form.pricingMode === 'fixed' ? ' active' : ''}`}
                              onClick={() => setForm({ ...form, pricingMode: 'fixed' })}
                            >
                              Prix fixe
                            </button>
                            <button
                              type="button"
                              className={`admin-segmented-btn${form.pricingMode === 'quote' ? ' active' : ''}`}
                              onClick={() => setForm({ ...form, pricingMode: 'quote' })}
                            >
                              Sur devis
                            </button>
                          </div>
                        </label>

                        {form.pricingMode === 'fixed' && (
                          <>
                            <div className="admin-form-row">
                              <label>
                                <span>Prix</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={form.prixIndicatif}
                                  onChange={(e) => setForm({ ...form, prixIndicatif: e.target.value })}
                                  placeholder="Ex. 25"
                                />
                              </label>
                              <label>
                                <span>Devise</span>
                                <input type="text" value={form.devise} readOnly />
                              </label>
                            </div>
                            <label>
                              <span>Unité de facturation</span>
                              <input
                                type="text"
                                value={form.unite}
                                onChange={(e) => setForm({ ...form, unite: e.target.value })}
                                placeholder="Ex. pièce, page, m²"
                              />
                            </label>
                          </>
                        )}
                      </div>
                    </div>

                    <label className="admin-checkbox">
                      <input
                        type="checkbox"
                        checked={form.actif}
                        onChange={(e) => setForm({ ...form, actif: e.target.checked })}
                      />
                      <span>Afficher sur la page Home (actif)</span>
                    </label>

                    <div className="admin-form-actions">
                      <button className="admin-btn admin-btn-primary" type="submit" disabled={saving}>
                        {saving
                          ? 'Enregistrement…'
                          : editingId
                            ? 'Enregistrer'
                            : 'Ajouter le service'}
                      </button>
                      {editingId && (
                        <button className="admin-btn" type="button" onClick={cancelEdit}>
                          Annuler
                        </button>
                      )}
                    </div>
                  </form>
                </section>

                <section className="admin-card">
                  <div className="admin-card-header">
                    <h2>Services enregistrés ({filteredServices.length})</h2>
                  </div>
                  {loading ? (
                    <p>Chargement des services…</p>
                  ) : filteredServices.length === 0 ? (
                    <p>Aucun service trouvé.</p>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Service</th>
                            <th>Catégorie</th>
                            <th>Tarif</th>
                            <th>Statut</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredServices.map((service) => (
                            <tr key={service._id}>
                              <td>
                                <strong>{service.nom}</strong>
                                {service.description && (
                                  <p className="admin-service-desc">{service.description}</p>
                                )}
                              </td>
                              <td>{categoryNameBySlug[service.categorySlug] || service.categorySlug}</td>
                              <td>
                                {service.prixIndicatif !== undefined && service.prixIndicatif !== null
                                  ? `${service.prixIndicatif} MAD${service.unite ? ` / ${service.unite}` : ''}`
                                  : service.unite || '—'}
                              </td>
                              <td>
                                <span
                                  className={`admin-badge ${service.actif !== false
                                    ? 'admin-badge-active'
                                    : 'admin-badge-inactive'
                                    }`}
                                >
                                  {service.actif !== false ? 'Actif' : 'Inactif'}
                                </span>
                              </td>
                              <td>
                                <div className="admin-row-actions">
                                  <button
                                    className="admin-btn admin-btn-sm"
                                    type="button"
                                    onClick={() => startEdit(service)}
                                  >
                                    Modifier
                                  </button>
                                  <button
                                    className="admin-btn admin-btn-danger admin-btn-sm"
                                    type="button"
                                    onClick={() => handleDelete(service)}
                                  >
                                    Supprimer
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          {activeTab === 'categories' && (
            <section className="admin-card">
              <div className="admin-card-header">
                <h2>Catégories ({categories.length})</h2>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Slug</th>
                      <th>Services</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.slug}>
                        <td><strong>{cat.nom}</strong></td>
                        <td>{cat.slug}</td>
                        <td>{services.filter((s) => s.categorySlug === cat.slug).length}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm"
                            onClick={() => handleEditCategory(cat)}
                          >
                            Modifier
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {!['overview', 'services', 'categories'].includes(activeTab) && (
            <section className="admin-card">
              <div className="admin-card-header">
                <h2>{NAV_ITEMS.find((n) => n.id === activeTab)?.label}</h2>
              </div>
              <p>Section prête pour les données de gestion correspondantes.</p>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

export default AdminAreaPage
