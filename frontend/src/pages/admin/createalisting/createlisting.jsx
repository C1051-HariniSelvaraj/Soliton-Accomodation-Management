import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Pencil, Plus, X } from 'lucide-react'
import { createApartment, updateApartment } from '../../../api/apartments.js'
import MultiSelect from '../../../components/multi-select/MultiSelect.jsx'
import './createlistings.css'

function defaultRoomName(index) {
  let suffix = ''
  let number = index + 1
  while (number > 0) {
    number -= 1
    suffix = String.fromCharCode(65 + (number % 26)) + suffix
    number = Math.floor(number / 26)
  }
  return `Room ${suffix}`
}

const createEmptyFlat = (index = 1) => ({
  flatName: `Flat ${index}`,
  twinSharingBedrooms: '0',
  singleSharingBedrooms: '0',
  roomNames: [],
})

const createEmptyForm = (createdBy = '') => ({
  name: '',
  googleMapsLink: '',
  city: '',
  genderPolicy: 'Any',
  amenities: [],
  roomInstructions: '',
  flats: [createEmptyFlat(1)],
  createdBy,
})

function createFormFromApartment(apartment) {
  return {
    name: apartment.name,
    googleMapsLink: apartment.google_maps_link || '',
    city: apartment.city,
    genderPolicy: apartment.gender_policy || 'Any',
    amenities: apartment.amenities || [],
    roomInstructions: apartment.room_instructions || '',
    flats: (apartment.flats || []).map((flat) => ({
      flatName: flat.flat_number,
      twinSharingBedrooms: String(flat.rooms.filter((room) => room.capacity === 2).length),
      singleSharingBedrooms: String(flat.rooms.filter((room) => room.capacity === 1).length),
      roomNames: flat.rooms.map((room) => room.room_label),
    })),
    createdBy: apartment.created_by || '',
  }
}

function CreateListing({ apartmentToEdit, onCreated, onEditClose, onUpdated }) {
  const dialogRef = useRef(null)
  const [form, setForm] = useState(() => (
    apartmentToEdit ? createFormFromApartment(apartmentToEdit) : createEmptyForm()
  ))
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const isEditing = Boolean(apartmentToEdit)

  useEffect(() => {
    if (apartmentToEdit) {
      dialogRef.current?.showModal()
    }
  }, [apartmentToEdit])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setFormError('')
  }

  function handleFlatChange(index, name, value) {
    setForm((currentForm) => ({
      ...currentForm,
      flats: currentForm.flats.map((flat, flatIndex) =>
        flatIndex === index
          ? {
            ...flat,
            [name]: value,
            ...(name === 'twinSharingBedrooms' || name === 'singleSharingBedrooms'
              ? {
                roomNames: Array.from(
                  {
                    length: Number(
                      name === 'twinSharingBedrooms'
                        ? value
                        : flat.twinSharingBedrooms,
                    ) + Number(
                      name === 'singleSharingBedrooms'
                        ? value
                        : flat.singleSharingBedrooms,
                    ),
                  },
                  (_, roomIndex) => flat.roomNames[roomIndex] || defaultRoomName(roomIndex),
                ),
              }
              : {}),
          }
          : flat,
      ),
    }))
    setFormError('')
  }

  function handleRoomNameChange(flatIndex, roomIndex, value) {
    setForm((currentForm) => ({
      ...currentForm,
      flats: currentForm.flats.map((flat, index) => (
        index === flatIndex
          ? {
            ...flat,
            roomNames: flat.roomNames.map((roomName, index) => (
              index === roomIndex ? value : roomName
            )),
          }
          : flat
      )),
    }))
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    if (!form.name.trim() || (!isEditing && !form.googleMapsLink.trim()) || !form.city.trim()) {
      setFormError('Complete all required fields before saving.')
      return
    }

    let flatDetails = []
    if (!isEditing) {
      flatDetails = form.flats.map((flat) => ({
        flat_name: flat.flatName.trim(),
        twin_sharing_bedrooms: Number(flat.twinSharingBedrooms),
        single_sharing_bedrooms: Number(flat.singleSharingBedrooms),
        room_names: flat.roomNames.map((roomName) => roomName.trim()),
      }))
      if (flatDetails.some((flat) =>
        flat.twin_sharing_bedrooms + flat.single_sharing_bedrooms < 1,
      )) {
        setFormError('Each flat needs at least one twin-sharing or single-sharing bedroom.')
        return
      }
    }

    setIsSaving(true)

    try {
      if (isEditing) {
        const apartment = await updateApartment(apartmentToEdit.id, {
          name: form.name.trim(),
          google_maps_link: form.googleMapsLink.trim() || null,
          city: form.city.trim(),
          gender_policy: form.genderPolicy,
          amenities: form.amenities,
          room_instructions: form.roomInstructions.trim() || null,
        })
        onUpdated(apartment)
      } else {
        const apartment = await createApartment({
          name: form.name.trim(),
          google_maps_link: form.googleMapsLink.trim(),
          city: form.city.trim(),
          gender_policy: form.genderPolicy,
          amenities: form.amenities,
          room_instructions: form.roomInstructions.trim() || null,
          total_flats: flatDetails.length,
          created_by: form.createdBy.trim() || null,
          flats: flatDetails,
        })
        onCreated(apartment)
        setForm((currentForm) => createEmptyForm(currentForm.createdBy))
      }
      dialogRef.current?.close()
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : `Unable to ${isEditing ? 'update' : 'save'} this property.`,
      )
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
        aria-labelledby="property-form-heading"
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
        onClose={() => {
          if (isEditing) {
            onEditClose()
          }
        }}
        ref={dialogRef}
      >
        <section className="create-panel">
          <div className="panel-heading">
            <div className="panel-heading-icon">
              {isEditing
                ? <Pencil aria-hidden="true" size={18} />
                : <Plus aria-hidden="true" size={18} />}
            </div>
            <div className="panel-heading-copy">
              <h2 id="property-form-heading">
                {isEditing ? 'Edit property' : 'Add a property'}
              </h2>
              <p>
                {isEditing
                  ? 'Update this property using the existing property form.'
                  : 'Add the property and configure the bedrooms in each flat.'}
              </p>
            </div>
            <button
              aria-label={isEditing ? 'Close edit property form' : 'Close dialog'}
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
                required={!isEditing}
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

            <div className="field-group">
              <label htmlFor="property-gender-policy">Accommodation for</label>
              <select
                id="property-gender-policy"
                name="genderPolicy"
                onChange={handleChange}
                value={form.genderPolicy}
              >
                <option value="Any">Any gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
              <span className="field-hint">
                Choose which employees this property is intended to accommodate.
              </span>
            </div>

            <section aria-labelledby="flat-details-heading" className="flat-details">
              <div className="flat-details-heading">
                <div>
                  <h3 id="flat-details-heading">Flats and bedrooms</h3>
                  <p>
                    {isEditing
                      ? 'Existing flat and bedroom details are shown for reference and will not be changed.'
                      : 'Name each flat and room, then enter its bedroom sharing counts.'}
                  </p>
                </div>
                {!isEditing && (
                  <button
                    className="text-button"
                    onClick={() => {
                      setForm((currentForm) => ({
                        ...currentForm,
                        flats: [...currentForm.flats, createEmptyFlat(
                          currentForm.flats.reduce((highest, flat) => {
                            const match = flat.flatName.match(/^Flat\s+(\d+)$/i)
                            return match ? Math.max(highest, Number(match[1])) : highest
                          }, 0) + 1,
                        )],
                      }))
                      setFormError('')
                    }}
                    type="button"
                  >
                    <Plus aria-hidden="true" size={14} />
                    Add flat
                  </button>
                )}
              </div>

              <div className="flat-details-list">
                {isEditing && form.flats.length === 0 && (
                  <p className="field-hint">No flat or bedroom details are recorded for this property.</p>
                )}
                {form.flats.map((flat, index) => (
                  <fieldset className="flat-detail-card" key={index}>
                    <legend>{flat.flatName || `Flat ${index + 1}`}</legend>
                    <div className="flat-detail-fields">
                      <div className="field-group">
                        <label htmlFor={`flat-${index}-name`}>Flat name</label>
                        <input
                          id={`flat-${index}-name`}
                          maxLength={50}
                          disabled={isEditing}
                          name="flatName"
                          onChange={(event) =>
                            handleFlatChange(index, event.target.name, event.target.value)
                          }
                          required
                          value={flat.flatName}
                        />
                      </div>
                      <div className="field-group">
                        <label htmlFor={`flat-${index}-twin`}>
                          Twin-sharing bedrooms
                        </label>
                        <input
                          id={`flat-${index}-twin`}
                          min="0"
                          disabled={isEditing}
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
                          disabled={isEditing}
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
                    {(Number(flat.twinSharingBedrooms) + Number(flat.singleSharingBedrooms)) > 0 && (
                      <div className="flat-room-names">
                        <p className="flat-room-names-heading">Room names</p>
                        {flat.roomNames.map((roomName, roomIndex) => {
                          const capacity = roomIndex < Number(flat.twinSharingBedrooms) ? 2 : 1
                          return (
                            <div className="field-group" key={roomIndex}>
                              <label htmlFor={`flat-${index}-room-${roomIndex}`}>
                                Room {roomIndex + 1} · {capacity} {capacity === 1 ? 'person' : 'people'}
                              </label>
                              <input
                                id={`flat-${index}-room-${roomIndex}`}
                                maxLength={50}
                                disabled={isEditing}
                                onChange={(event) =>
                                  handleRoomNameChange(index, roomIndex, event.target.value)
                                }
                                required
                                value={roomName}
                              />
                            </div>
                          )
                        })}
                      </div>
                    )}
                    {!isEditing && form.flats.length > 1 && (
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

            {!isEditing && <div className="field-group">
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
            </div>}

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
                {isSaving
                  ? `${isEditing ? 'Updating' : 'Saving'} property…`
                  : isEditing ? 'Save changes' : 'Save property'}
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
