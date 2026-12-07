import AppLink from '../ui/AppLink'

export default function HeroSection({ hero }) {
  return (
    <section className="hero">
      <div className="hero-pattern" aria-hidden="true" />
      <div className="container hero-grid">
        <div className="hero-copy fade-in">
          <span className="badge">
            <span className="badge-dot" aria-hidden="true" />
            {hero.badge}
          </span>
          <h1>{hero.title}</h1>
          <p className="lead">{hero.description}</p>

          <div className="actions">
            {hero.ctaPrimaryHref && hero.ctaPrimaryLabel ? (
              <AppLink href={hero.ctaPrimaryHref} className="btn btn-primary">
                {hero.ctaPrimaryLabel}
                <span aria-hidden="true">&rarr;</span>
              </AppLink>
            ) : null}
            <AppLink href={hero.ctaSecondaryHref} className="btn btn-ghost">
              {hero.ctaSecondaryLabel}
            </AppLink>
          </div>
        </div>

        <aside className="hero-card fade-in" aria-label="Indicadores institucionales">
          <div className="hero-card-top">
            <span className="hero-card-eyebrow">Ecosistema Digital SGUMS</span>
            <span className="hero-card-year">2026</span>
          </div>
          <h3>Gestión académica e información en un solo lugar</h3>
          <p>
            Plataforma tecnológica diseñada para acompañar el ingreso estudiantil,
            la consulta curricular y los servicios de nuestra comunidad universitaria.
          </p>

          <div className="kpi-grid">
            <article className="kpi">
              <strong>2</strong>
              <span>Sedes activas</span>
            </article>
            <article className="kpi">
              <strong>+7</strong>
              <span>PNF habilitados</span>
            </article>
            <article className="kpi">
              <strong>2 Regímenes</strong>
              <span>Semestral y trimestral</span>
            </article>
            <article className="kpi">
              <strong>24/7</strong>
              <span>Portal en línea</span>
            </article>
          </div>
        </aside>
      </div>
    </section>
  )
}
