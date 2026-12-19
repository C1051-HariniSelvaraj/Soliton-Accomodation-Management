import { useEffect, useRef, useState } from 'react'
import { createApartment, fetchApartments } from '../api/apartments.js'
import './listings.css'

const emptyForm = {
  name: '',
  address: '',
  city: '',
  totalFlats: '',
  createdBy: '',
}

function BuildingIcon({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M4 20V5.8c0-.5.3-.9.8-1l6.5-1.6c.6-.2 1.2.3 1.2 1V20m0-10 6.5-1.6c.6-.2 1.2.3 1.2 1V20M2.5 20h19M7.5 8h1m-1 4h1m-1 4h1m4-4h1m-1 4h1m4-4h1m-1 4h1"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  )
}

function PinIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
      <path
        d="M16 8.3c0 4.2-6 9.2-6 9.2S4 12.5 4 8.3a6 6 0 1 1 12 0Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="10" cy="8" r="2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function Listings() {
  const dialogRef = useRef(null)
  const [form, setForm] = useState(emptyForm)
  const [apartments, setApartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchApartments({ signal: controller.signal })
      .then((results) => {
        setApartments(results)
        setLoadError('')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setLoadError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [loadAttempt])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setFormError('')
    setSuccessMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setSuccessMessage('')

    if (!form.name.trim() || !form.address.trim() || !form.city.trim()) {
      setFormError('Complete all required fields before saving.')
      return
    }

    setIsSaving(true)

    try {
      const apartment = await createApartment({
        name: form.name.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        total_flats: Number(form.totalFlats),
        created_by: form.createdBy.trim() || null,
      })

      setApartments((currentApartments) => [
        apartment,
        ...currentApartments.filter((item) => item.id !== apartment.id),
      ])
      setLoadError('')
      setForm((currentForm) => ({ ...emptyForm, createdBy: currentForm.createdBy }))
      setSuccessMessage(`${apartment.name} has been added to your properties.`)
      dialogRef.current?.close()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save this property.')
    } finally {
      setIsSaving(false)
    }
  }

  const totalFlats = apartments.reduce((total, apartment) => total + apartment.total_flats, 0)
  const cityCount = new Set(apartments.map((apartment) => apartment.city)).size

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <a className="brand" href="#main-content" aria-label="Staywise admin home">
          <span className="brand-mark">
            <BuildingIcon />
          </span>
          <span className="brand-name">staywise<span>.</span></span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav aria-label="Admin navigation" className="sidebar-nav">
          <a className="nav-item nav-item-active" href="#property-list">
            <BuildingIcon />
            <span>Properties</span>
            <span className="nav-indicator" />
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="admin-avatar" aria-hidden="true">A</div>
          <div>
            <strong>Administrator</strong>
            <span>Property manager</span>
          </div>
          <span className="online-indicator" aria-label="Online" />
        </div>
      </aside>

      <main className="main-content" id="main-content">
        <div className="page-content">
          <section className="page-heading">
            <div>
              <p className="eyebrow">PROPERTY MANAGEMENT</p>
              <h1>Properties</h1>
              <p className="page-description">
                Add and manage the places your employees can call home.
              </p>
            </div>
            <button
              className="button button-primary heading-action"
              onClick={() => {
                setFormError('')
                dialogRef.current?.showModal()
              }}
              type="button"
            >
              <span aria-hidden="true">+</span>
              Add a property
            </button>
          </section>

          {successMessage && <p className="page-success" role="status">{successMessage}</p>}

          <section aria-label="Property overview" className="overview-grid">
            <article className="overview-card">
              <span className="overview-icon icon-green"><BuildingIcon /></span>
              <div>
                <p>Properties listed</p>
                <strong>{isLoading ? '—' : apartments.length}</strong>
              </div>
              <span className="overview-caption">in your portfolio</span>
            </article>
            <article className="overview-card">
              <span className="overview-icon icon-blue">
                <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                  <path d="M4 20V6l8-3 8 3v14M8 9h1m6 0h1m-8 4h1m6 0h1m-7 7v-4h4v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
                </svg>
              </span>
              <div>
                <p>Flats registered</p>
                <strong>{isLoading ? '—' : totalFlats}</strong>
              </div>
              <span className="overview-caption">across properties</span>
            </article>
            <article className="overview-card">
              <span className="overview-icon icon-amber"><PinIcon /></span>
              <div>
                <p>Locations</p>
                <strong>{isLoading ? '—' : cityCount}</strong>
              </div>
              <span className="overview-caption">cities covered</span>
            </article>
          </section>

          <div className="workspace-grid">
            <section className="panel listings-panel" id="property-list" aria-labelledby="listings-heading">
              <div className="listings-heading">
                <div>
                  <h2 id="listings-heading">Your properties</h2>
                  <p>Properties available in your accommodation portfolio.</p>
                </div>
                {!isLoading && <span className="count-badge">{apartments.length} listed</span>}
              </div>

              {loadError ? (
                <div className="list-state list-error" role="alert">
                  <span className="state-symbol" aria-hidden="true">!</span>
                  <strong>Couldn’t load properties</strong>
                  <p>{loadError}</p>
                  <button
                    className="text-button"
                    onClick={() => {
                      setIsLoading(true)
                      setLoadAttempt((attempt) => attempt + 1)
                    }}
                    type="button"
                  >
                    Try again
                  </button>
                </div>
              ) : isLoading ? (
                <div className="list-state" aria-live="polite">
                  <span className="loading-spinner" />
                  <p>Loading properties…</p>
                </div>
              ) : apartments.length === 0 ? (
                <div className="list-state">
                  <span className="empty-building"><BuildingIcon /></span>
                  <strong>No properties yet</strong>
                  <p>Your new property will appear here after you add it.</p>
                </div>
              ) : (
                <ul className="property-list">
                  {apartments.map((apartment) => (
                    <li className="property-card" key={apartment.id}>
                      <div className="property-card-icon"><BuildingIcon /></div>
                      <div className="property-card-content">
                        <div className="property-card-title">
                          <h3>{apartment.name}</h3>
                          <span className="property-status"><span /> Active</span>
                        </div>
                        <p className="property-address">
                          <PinIcon />
                          <span>{apartment.address}, {apartment.city}</span>
                        </p>
                        <div className="property-card-meta">
                          <span><strong>{apartment.total_flats}</strong> flats</span>
                          <span className="meta-divider" />
                          <span>Added {new Date(apartment.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <dialog
            aria-labelledby="create-heading"
            className="property-dialog"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                event.currentTarget.close()
              }
            }}
            ref={dialogRef}
          >
            <section className="create-panel">
              <div className="panel-heading">
                <div className="panel-heading-icon"><span aria-hidden="true">+</span></div>
                <div className="panel-heading-copy">
                  <h2 id="create-heading">Add a property</h2>
                  <p>Start by entering the basic property details.</p>
                </div>
                <button
                  aria-label="Close dialog"
                  className="dialog-close"
                  onClick={() => dialogRef.current?.close()}
                  type="button"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <form className="property-form" onSubmit={handleSubmit}>
                <div className="field-group">
                  <label htmlFor="property-name">Property name</label>
                  <input
                    autoComplete="organization"
                    id="property-name"
                    maxLength={255}
                    name="name"
                    onChange={handleChange}
                    placeholder="e.g. Cedar Grove Residence"
                    required
                    value={form.name}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="property-address">Street address</label>
                  <input
                    autoComplete="street-address"
                    id="property-address"
                    maxLength={500}
                    name="address"
                    onChange={handleChange}
                    placeholder="Building, street, area"
                    required
                    value={form.address}
                  />
                </div>

                <div className="form-row">
                  <div className="field-group">
                    <label htmlFor="property-city">City</label>
                    <input
                      autoComplete="address-level2"
                      id="property-city"
                      maxLength={100}
                      name="city"
                      onChange={handleChange}
                      placeholder="e.g. Bengaluru"
                      required
                      value={form.city}
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="total-flats">Total flats</label>
                    <input
                      id="total-flats"
                      min="0"
                      name="totalFlats"
                      onChange={handleChange}
                      placeholder="0"
                      required
                      step="1"
                      type="number"
                      value={form.totalFlats}
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="created-by">Admin user ID (optional)</label>
                  <input
                    autoComplete="off"
                    id="created-by"
                    name="createdBy"
                    onChange={handleChange}
                    placeholder="Will be added automatically when login is connected"
                    value={form.createdBy}
                  />
                  <span className="field-hint">
                    Leave blank for now. This will be populated from your login later.
                  </span>
                </div>

                {formError && <p className="form-message form-error" role="alert">{formError}</p>}

                <div className="form-footer">
                  <span className="required-note"><span aria-hidden="true">*</span> Required fields</span>
                  <button className="button button-primary submit-button" disabled={isSaving} type="submit">
                    {isSaving ? 'Saving property…' : 'Save property'}
                    {!isSaving && <span aria-hidden="true">→</span>}
                  </button>
                </div>
              </form>
            </section>
          </dialog>
        </div>
      </main>
    </div>
  )
}

export default Listings
