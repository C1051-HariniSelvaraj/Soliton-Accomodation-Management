import { BedDouble, Building2, Users } from 'lucide-react'
import './summary cards.css'

function SummaryCard({
  caption,
  className,
  genderCounts,
  isGenderSummaryLoading,
  label,
  value,
  icon: Icon,
}) {
  return (
    <article className={`overview-card${genderCounts ? ' overview-card-gender' : ''}`}>
      <span className={`overview-icon ${className}`}>
        <Icon aria-hidden="true" />
      </span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
      {genderCounts ? (
        <div aria-label="Count by accommodation gender" className="overview-gender-counts">
          <span>
            <span>Male</span>
            <strong>{isGenderSummaryLoading ? '—' : genderCounts.Male ?? '—'}</strong>
          </span>
          <span>
            <span>Female</span>
            <strong>{isGenderSummaryLoading ? '—' : genderCounts.Female ?? '—'}</strong>
          </span>
        </div>
      ) : (
        <span className="overview-caption">{caption}</span>
      )}
    </article>
  )
}

function SummaryCards({
  apartmentCount,
  accommodationCapacity,
  availablePeople,
  isAvailabilityLoading,
  capacityByGender,
  availableByGender,
  genderSummaryLoading,
  isLoading,
  showGenderSummary = false,
  showAccommodationSummary = false,
  totalFlats,
}) {
  return (
    <section
      aria-label="Apartment overview"
      className={`overview-grid${showAccommodationSummary ? ' overview-grid-booking' : ''}${showGenderSummary ? ' overview-grid-gender' : ''}`}
    >
      <SummaryCard
        caption="in your portfolio"
        className="icon-green"
        icon={Building2}
        label="Apartments listed"
        value={isLoading ? '—' : apartmentCount}
      />
      <SummaryCard
        caption="across apartments"
        className="icon-blue"
        icon={Building2}
        label="Flats registered"
        value={isLoading ? '—' : totalFlats}
      />
      {showGenderSummary && (
        <>
          <SummaryCard
            className="icon-amber"
            genderCounts={capacityByGender || { Male: null, Female: null }}
            icon={BedDouble}
            isGenderSummaryLoading={genderSummaryLoading}
            label="People can be accommodated"
            value={genderSummaryLoading || !capacityByGender
              ? '—'
              : capacityByGender.Male + capacityByGender.Female}
          />
          <SummaryCard
            className="icon-blue"
            genderCounts={availableByGender || { Male: null, Female: null }}
            icon={Users}
            isGenderSummaryLoading={genderSummaryLoading}
            label="Accommodations left"
            value={genderSummaryLoading || !availableByGender
              ? '—'
              : availableByGender.Male + availableByGender.Female}
          />
        </>
      )}
      {showAccommodationSummary && (
        <>
          <SummaryCard
            caption="total bed capacity"
            className="icon-amber"
            icon={BedDouble}
            label="People can be accommodated"
            value={isAvailabilityLoading || accommodationCapacity === null
              ? '—'
              : accommodationCapacity}
          />
          <SummaryCard
            caption="for selected dates"
            className="icon-blue"
            icon={Users}
            label="People who can still be accommodated"
            value={isAvailabilityLoading || availablePeople === null
              ? '—'
              : availablePeople}
          />
        </>
      )}
    </section>
  )
}

export default SummaryCards
