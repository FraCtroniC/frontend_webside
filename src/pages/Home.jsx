import HeroSection from '../components/sections/HeroSection'
import InfoCard from '../components/ui/InfoCard'
import AppLink from '../components/ui/AppLink'
import { useSiteData } from '../hooks/useSiteData'

export default function Home() {
  const { content, isLoading, error } = useSiteData()

  if (isLoading) {
    return (
      <section className="section">
        <div className="container">
          <p>Cargando contenido institucional...</p>
        </div>
      </section>
    )
  }

  if (error || !content) {
    return (
      <section className="section">
        <div className="container">
          <h1>No fue posible cargar la página principal</h1>
          <p>{error || 'Intenta nuevamente en unos minutos.'}</p>
        </div>
      </section>
    )
  }

  return (
    <>
      <HeroSection hero={content.hero} />

      <section className="section section--white">
        <div className="container">
          <div className="section-title">
            <div>
              <span className="eyebrow">Ejes Universitarios</span>
              <h2>Información institucional destacada</h2>
            </div>
            <p>
              Programas de formación, admisiones y servicios pensados para acompañar a toda
              la comunidad estudiantil y académica.
            </p>
          </div>

          <div className="cards-grid">
            {content.highlights.map((item) => (
              <InfoCard
                key={item.title}
                tag={item.tag}
                icon={item.icon}
                title={item.title}
                description={item.description}
                href={item.href}
                label={item.label}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--muted">
        <div className="container stack">
          <div className="section-title">
            <div>
              <span className="eyebrow">Actualidad</span>
              <h2>Noticias y avisos UPTNTMS</h2>
            </div>
            <p>Actualizaciones oficiales, publicaciones y procesos vigentes de nuestra universidad.</p>
          </div>

          <div className="cards-grid">
            {content.news.map((item) => (
              <InfoCard
                key={item.title}
                tag={item.tag}
                title={item.title}
                description={item.body}
                href={item.href}
                label={item.linkLabel}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--white section--cta">
        <div className="container">
          <div className="cta">
            <div className="cta-copy">
              <span className="eyebrow eyebrow--soft">Sistema SGUMS</span>
              <h3>Acceso al portal académico y administrativo</h3>
              <p>
                Estudiantes, docentes y personal administrativo pueden gestionar inscripciones,
                horarios, calificaciones y constancias desde el portal interno SGUMS.
              </p>
            </div>
            <AppLink href="/login" className="btn btn-primary cta-btn">
              Entrar al portal
              <span aria-hidden="true">&rarr;</span>
            </AppLink>
          </div>
        </div>
      </section>
    </>
  )
}
