import { apiConfig } from './api'

const fallbackContent = {
  hero: {
    badge: 'UPTNTMS · Complejo Educativo Virtual',
    title: 'Universidad Politécnica Territorial del Norte del Táchira Manuela Sáenz',
    description:
      'Bienvenidos a nuestro portal institucional y espacio educativo virtual, diseñado para integrar la gestión académica, la oferta de formación y el acompañamiento a toda la comunidad universitaria.',
    ctaPrimaryLabel: 'Preinscripción en línea',
    ctaPrimaryHref: '/admissions',
    ctaSecondaryLabel: 'Conocer la universidad',
    ctaSecondaryHref: '/about',
  },
  highlights: [
    {
      tag: 'Oferta Académica',
      icon: 'programs',
      title: 'Programas Nacionales de Formación (PNF)',
      description:
        'Formación alineada con las necesidades productivas y sociales del territorio, con oferta en régimen semestral y trimestral.',
      href: '/services',
      label: 'Explorar programas',
    },
    {
      tag: 'Admisiones',
      icon: 'admissions',
      title: 'Preinscripción y requisitos de ingreso',
      description:
        'Consulta los recaudos oficiales, períodos académicos abiertos y formaliza tu solicitud de nuevo ingreso en línea.',
      href: '/admissions',
      label: 'Ir a admisiones',
    },
    {
      tag: 'Institución',
      icon: 'campus',
      title: 'Comunidad y servicios universitarios',
      description:
        'Conoce nuestra historia, misión, visión, sedes y servicios orientados a fortalecer tu trayectoria universitaria.',
      href: '/about',
      label: 'Conocer sedes',
    },
  ],
  news: [
    {
      tag: 'Censo 2026',
      title: 'Censo de grado 2026',
      body: 'Registro abierto para aspirantes a grado. Consulta y completa el formulario oficial publicado por la universidad.',
      href: 'https://docs.google.com/forms/d/e/1FAIpQLSdC2wPJxaeYkwYcqCREGguk876pws-DSQ5Bh682tFMfFBHgzw/viewform',
      linkLabel: 'Ir al registro',
    },
    {
      tag: 'Publicación',
      title: 'Periódico Enfoque Contemporáneo UPTNTMS',
      body: 'Edición institucional disponible para lectura y descarga directa en formato PDF.',
      href: 'https://www.uptntmanuelasaenz-lafria.com.ve/descargas-pdf/periodicoXXXIII.pdf',
      linkLabel: 'Descargar periódico',
    },
    {
      tag: 'Nota Informativa',
      title: 'Actualizaciones académicas vigentes',
      body: 'Información relevante sobre calendario académico, proceso de preinscripción y transformación educativa universitaria.',
      href: '/admissions',
      linkLabel: 'Ver información',
    },
  ],
  contact: {
    email: 'uptntmanuelasaenz.ce@gmail.com',
    usefulLinks: [
      {
        title: 'Historia de la UPTNTMS',
        href: '/about#history',
      },
      {
        title: 'Misión y visión',
        href: '/about#mission',
      },
      {
        title: 'Proyección institucional',
        href: '/about#vision',
      },
    ],
  },
  admissions: {
    intro:
      'Proceso de inscripción de nuevo ingreso para asignados OPSU y no asignados, según los períodos académicos activos informados por la universidad.',
    requirements: [
      'Original y copia de la planilla de inscripción.',
      'Planilla de pre-registro o formulario de preinscripción completo.',
      'Copia legible de la cédula de identidad o pasaporte.',
      'Dos fotografías tipo carnet.',
      'Copia de la cédula de identidad ampliada y centrada.',
      'Original y copia de partida de nacimiento.',
      'Copia del título de bachiller o fondo negro del título según el proceso publicado.',
      'Original y copia de notas certificadas.',
      'Original de constancia de buena conducta.',
      'Original de comprobante RUSNIES (OPSU).',
      'Constancia o planilla de asignación OPSU cuando aplique.',
      'Constancia de estudios, programa analítico o equivalencias para traslado o reingreso.',
      'Original de certificado de salud para PNF aplicables.',
      'Soportes adicionales solicitados por la carrera o por el período académico vigente.',
    ],
  },
}

export async function getPublicContent() {
  return {
    ...fallbackContent,
    backendBase: apiConfig.baseURL,
  }
}
