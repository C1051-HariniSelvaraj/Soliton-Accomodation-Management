import { Building2, MapPin } from 'lucide-react'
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

function SummaryCards({ apartmentCount, cityCount, isLoading, totalFlats }) {
  return (
    <section aria-label="Property overview" className="overview-grid">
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
      <SummaryCard
        caption="cities covered"
        className="icon-amber"
        icon={MapPin}
        label="Locations"
        value={isLoading ? '—' : cityCount}
      />
    </section>
  )
}

export default SummaryCards
