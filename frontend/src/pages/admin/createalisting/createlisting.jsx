import { useRef, useState } from 'react'
import { ArrowRight, Plus, X } from 'lucide-react'
import { createApartment } from '../../../api/apartments.js'
import MultiSelect from '../../../components/multi-select/MultiSelect.jsx'
import './createlistings.css'

const createEmptyFlat = () => ({
  twinSharingBedrooms: '0',
  singleSharingBedrooms: '0',
})

const createEmptyForm = (createdBy = '') => ({
  name: '',
  googleMapsLink: '',
  city: '',
  amenities: [],
  roomInstructions: '',
  flats: [createEmptyFlat()],
  createdBy,
})

function CreateListing({ onCreated }) {
  const dialogRef = useRef(null)
  const [form, setForm] = useState(createEmptyForm)
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setFormError('')
  }

  function handleFlatChange(index, name, value) {
    setForm((currentForm) => ({
      ...currentForm,
      flats: currentForm.flats.map((flat, flatIndex) =>
        flatIndex === index ? { ...flat, [name]: value } : flat,
      ),
    }))
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    if (!form.name.trim() || !form.googleMapsLink.trim() || !form.city.trim()) {
      setFormError('Complete all required fields before saving.')
      return
    }

    const flatDetails = form.flats.map((flat) => ({
      twin_sharing_bedrooms: Number(flat.twinSharingBedrooms),
      single_sharing_bedrooms: Number(flat.singleSharingBedrooms),
    }))
    if (flatDetails.some((flat) =>
      flat.twin_sharing_bedrooms + flat.single_sharing_bedrooms < 1,
    )) {
      setFormError('Each flat needs at least one twin-sharing or single-sharing bedroom.')
      return
    }

    setIsSaving(true)

    try {
      const apartment = await createApartment({
        name: form.name.trim(),
        google_maps_link: form.googleMapsLink.trim(),
        city: form.city.trim(),
        amenities: form.amenities,
        room_instructions: form.roomInstructions.trim() || null,
        total_flats: flatDetails.length,
        created_by: form.createdBy.trim() || null,
        flats: flatDetails,
      })

      onCreated(apartment)
      setForm((currentForm) => createEmptyForm(currentForm.createdBy))
      dialogRef.current?.close()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save this property.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <button
        className="button button-primary heading-action"
        onClick={() => {
          setFormError('')
          dialogRef.current?.showModal()
        }}
        type="button"
      >
        <Plus aria-hidden="true" size={16} />
        Add a property
      </button>

      <dialog
        aria-labelledby="create-heading"
        className="property-dialog"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const bounds = event.currentTarget.getBoundingClientRect()
            const clickedOutside = event.clientX < bounds.left
              || event.clientX > bounds.right
              || event.clientY < bounds.top
              || event.clientY > bounds.bottom

            if (clickedOutside) {
              event.currentTarget.close()
            }
          }
        }}
        ref={dialogRef}
      >
        <section className="create-panel">
          <div className="panel-heading">
            <div className="panel-heading-icon">
              <Plus aria-hidden="true" size={18} />
            </div>
            <div className="panel-heading-copy">
              <h2 id="create-heading">Add a property</h2>
              <p>Add the property and configure the bedrooms in each flat.</p>
            </div>
            <button
              aria-label="Close dialog"
              className="dialog-close"
              onClick={() => dialogRef.current?.close()}
              type="button"
            >
              <X aria-hidden="true" size={16} />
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
              <label htmlFor="property-google-maps-link">Google Maps link</label>
              <input
                autoComplete="url"
                id="property-google-maps-link"
                name="googleMapsLink"
                onChange={handleChange}
                placeholder="Paste a Google Maps link"
                required
                type="url"
                value={form.googleMapsLink}
              />
            </div>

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

            <section aria-labelledby="flat-details-heading" className="flat-details">
              <div className="flat-details-heading">
                <div>
                  <h3 id="flat-details-heading">Flats and bedrooms</h3>
                  <p>Add each flat and enter its bedroom sharing counts.</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => {
                    setForm((currentForm) => ({
                      ...currentForm,
                      flats: [...currentForm.flats, createEmptyFlat()],
                    }))
                    setFormError('')
                  }}
                  type="button"
                >
                  <Plus aria-hidden="true" size={14} />
                  Add flat
                </button>
              </div>

              <div className="flat-details-list">
                {form.flats.map((flat, index) => (
                  <fieldset className="flat-detail-card" key={index}>
                    <legend>Flat {index + 1}</legend>
                    <div className="flat-detail-fields">
                      <div className="field-group">
                        <label htmlFor={`flat-${index}-twin`}>
                          Twin-sharing bedrooms
                        </label>
                        <input
                          id={`flat-${index}-twin`}
                          min="0"
                          name="twinSharingBedrooms"
                          onChange={(event) =>
                            handleFlatChange(index, event.target.name, event.target.value)
                          }
                          required
                          step="1"
                          type="number"
                          value={flat.twinSharingBedrooms}
                        />
                      </div>
                      <div className="field-group">
                        <label htmlFor={`flat-${index}-single`}>
                          Single-sharing bedrooms
                        </label>
                        <input
                          id={`flat-${index}-single`}
                          min="0"
                          name="singleSharingBedrooms"
                          onChange={(event) =>
                            handleFlatChange(index, event.target.name, event.target.value)
                          }
                          required
                          step="1"
                          type="number"
                          value={flat.singleSharingBedrooms}
                        />
                      </div>
                    </div>
                    {form.flats.length > 1 && (
                      <button
                        className="remove-flat-button"
                        onClick={() => {
                          setForm((currentForm) => ({
                            ...currentForm,
                            flats: currentForm.flats.filter(
                              (_, flatIndex) => flatIndex !== index,
                            ),
                          }))
                          setFormError('')
                        }}
                        type="button"
                      >
                        Remove flat
                      </button>
                    )}
                  </fieldset>
                ))}
              </div>
            </section>

            <div className="field-group">
              <label htmlFor="room-instructions">Room instructions (optional)</label>
              <textarea
                id="room-instructions"
                maxLength={5000}
                name="roomInstructions"
                onChange={handleChange}
                placeholder="What should guests do, and what should they avoid in the room?"
                rows={4}
                value={form.roomInstructions}
              />
              <span className="field-hint">
                Add any room-specific rules or instructions for guests.
              </span>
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

            <MultiSelect
              hint="Choose an option or type an amenity and press Enter to add it."
              id="property-amenities"
              label="Property amenities"
              onChange={(amenities) => {
                setForm((currentForm) => ({ ...currentForm, amenities }))
                setFormError('')
              }}
              value={form.amenities}
            />

            {formError && <p className="form-message form-error" role="alert">{formError}</p>}

            <div className="form-footer">
              <span className="required-note"><span aria-hidden="true">*</span> Required fields</span>
              <button className="button button-primary submit-button" disabled={isSaving} type="submit">
                {isSaving ? 'Saving property…' : 'Save property'}
                {!isSaving && <ArrowRight aria-hidden="true" size={14} />}
              </button>
            </div>
          </form>
        </section>
      </dialog>
    </>
  )
}

export default CreateListing
