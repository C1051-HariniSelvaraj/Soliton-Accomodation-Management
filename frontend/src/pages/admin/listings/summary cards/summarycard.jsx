import { BedDouble, Building2, Users } from 'lucide-react'
import './summary cards.css'

function SummaryCard({ caption, className, label, value, icon: Icon }) {
  return (
    <article className="overview-card">
      <span className={`overview-icon ${className}`}>
        <Icon aria-hidden="true" />
      </span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
      <span className="overview-caption">{caption}</span>
    </article>
  )
}

function SummaryCards({
  apartmentCount,
  accommodationCapacity,
  availablePeople,
  isAvailabilityLoading,
  isLoading,
  showAccommodationSummary = false,
  totalFlats,
}) {
  return (
    <section
      aria-label="Property overview"
      className={`overview-grid${showAccommodationSummary ? ' overview-grid-booking' : ''}`}
    >
      <SummaryCard
        caption="in your portfolio"
        className="icon-green"
        icon={Building2}
        label="Properties listed"
        value={isLoading ? '—' : apartmentCount}
      />
      <SummaryCard
        caption="across properties"
        className="icon-blue"
        icon={Building2}
        label="Flats registered"
        value={isLoading ? '—' : totalFlats}
      />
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
