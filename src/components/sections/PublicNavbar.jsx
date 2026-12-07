import { useEffect, useState } from 'react'
import { useCurrentPath } from '../../hooks/useCurrentPath'
import AppLink from '../ui/AppLink'
import universityLogo from '../../assets/logo.png'
import { fetchFromApi } from '../../services/api'

const baseMenu = [
  { href: '/', label: 'Inicio' },
  { href: '/about', label: 'Nosotros' },
  { href: '/services', label: 'Programas' },
  { href: '/admissions', label: 'Admisiones' },
  { href: '/contact', label: 'Contacto' },
]

export default function PublicNavbar() {
  const path = useCurrentPath()
  const [menuOpen, setMenuOpen] = useState(false)
  const [openPeriods, setOpenPeriods] = useState([])

  useEffect(() => {
    let cancelled = false

    async function checkOpenPeriods() {
      try {
        const periods = await fetchFromApi('/periods')
        const list = Array.isArray(periods) ? periods : []
        const activeOpen = list.filter(
          (p) =>
            String(p?.period_status || '').trim().toLowerCase() === 'activo' &&
            String(p?.enrollment_status || '').trim().toLowerCase() === 'abierta'
        )
        if (!cancelled) {
          setOpenPeriods(activeOpen)
        }
      } catch {
        try {
          const period = await fetchFromApi('/periods/active')
          const isOpen =
            String(period?.period_status || '').trim().toLowerCase() === 'activo' &&
            String(period?.enrollment_status || '').trim().toLowerCase() === 'abierta'
          if (!cancelled) {
            setOpenPeriods(isOpen && period ? [period] : [])
          }
        } catch {
          if (!cancelled) {
            setOpenPeriods([])
          }
        }
      }
    }

    checkOpenPeriods()
    return () => {
      cancelled = true
    }
  }, [])

  const enrollmentOpen = openPeriods.length > 0
  const menu = enrollmentOpen ? baseMenu : baseMenu.filter((item) => item.href !== '/admissions')

  useEffect(() => {
    if (!menuOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className={`site-header${menuOpen ? ' menu-open' : ''}`}>
      <div className="site-topbar">
        <div className="container site-topbar-inner">
          <span className="site-topbar-location">
            UPTNT Manuela Sáenz · La Fría, Estado Táchira
          </span>
          <div className="site-topbar-right">
            {enrollmentOpen ? (
              <AppLink href="/admissions" className="site-topbar-pill" onClick={closeMenu}>
                <span className="site-topbar-dot" aria-hidden="true" />
                Inscripciones abiertas:{' '}
                {openPeriods.map((p) => p.name_period).join(' · ')}
              </AppLink>
            ) : (
              <span className="site-topbar-muted">Portal Institucional Oficial</span>
            )}
          </div>
        </div>
      </div>

      <div className="container site-header-inner">
        <AppLink href="/" className="brand" aria-label="Ir al inicio" onClick={closeMenu}>
          <img className="brand-mark" src={universityLogo} alt="Logo de la UPTNT Manuela Sáenz" />
          <span className="brand-copy">
            <strong>SGUMS</strong>
            <small>UPTNT Manuela Sáenz</small>
          </span>
        </AppLink>

        <button
          type="button"
          className="nav-toggle"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          onClick={() => setMenuOpen((current) => !current)}
        >
          <span className="nav-toggle-icon" aria-hidden="true">
            <span className="nav-toggle-bar" />
            <span className="nav-toggle-bar" />
            <span className="nav-toggle-bar" />
          </span>
        </button>

        <nav id="site-nav" className="nav" aria-label="Navegación principal">
          <div className="nav-panel-links">
            {menu.map((item, index) => (
              <AppLink
                key={item.href}
                href={item.href}
                className={path === item.href ? 'active' : ''}
                style={{ '--nav-index': index }}
                onClick={closeMenu}
              >
                {item.label}
              </AppLink>
            ))}
            <AppLink
              href="/login"
              className="btn btn-primary nav-cta"
              style={{ '--nav-index': menu.length }}
              onClick={closeMenu}
            >
              Portal SGUMS
            </AppLink>
          </div>
        </nav>
      </div>

      <button
        type="button"
        className="nav-backdrop"
        aria-label="Cerrar menú"
        tabIndex={menuOpen ? 0 : -1}
        onClick={closeMenu}
      />
    </header>
  )
}
