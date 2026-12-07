import AppLink from '../ui/AppLink'
import universityLogo from '../../assets/logo.png'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="cols">
          <section className="footer-brand-col">
            <div className="footer-brand">
              <img className="brand-mark" src={universityLogo} alt="Logo UPTNT Manuela Sáenz" />
              <div>
                <h3>UPTNT Manuela Sáenz</h3>
                <span>Sistema de Gestión Universitaria SGUMS</span>
              </div>
            </div>
            <p>
              Universidad Politécnica Territorial del Norte del Táchira Manuela Sáenz.
              Nuestro norte es la inclusión, la innovación tecnológica y la excelencia académica.
            </p>
          </section>

          <section>
            <h3>Institución</h3>
            <ul>
              <li>
                <AppLink href="/about#history">Historia de la UPTNTMS</AppLink>
              </li>
              <li>
                <AppLink href="/about#mission">Misión y visión</AppLink>
              </li>
              <li>
                <AppLink href="/services">Programas de formación (PNF)</AppLink>
              </li>
              <li>
                <AppLink href="/admissions">Admisiones y preinscripción</AppLink>
              </li>
            </ul>
          </section>

          <section>
            <h3>Contacto y acceso</h3>
            <ul>
              <li>
                <AppLink href="mailto:uptntmanuelasaenz.ce@gmail.com" external>
                  uptntmanuelasaenz.ce@gmail.com
                </AppLink>
              </li>
              <li>
                <AppLink href="/contact">Soporte y atención institucional</AppLink>
              </li>
              <li>
                <AppLink href="/login">Entrar al portal interno SGUMS</AppLink>
              </li>
            </ul>
          </section>
        </div>

        <div className="copyright">
          <span>© {new Date().getFullYear()} UPTNT Manuela Sáenz · SGUMS. Todos los derechos reservados.</span>
          <span>La Fría, Estado Táchira, Venezuela</span>
        </div>
      </div>
    </footer>
  )
}
