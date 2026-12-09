import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import ReadMoreList from '../components/ui/ReadMoreList'
import { useSiteData } from '../hooks/useSiteData'
import { requestJson, fetchFromApi, apiConfig } from '../services/api'

const fileAccept = '.jpg,.jpeg,.png,.webp'
const maxFileSize = 6 * 1024 * 1024
const currentYear = new Date().getFullYear()
const minApplicantAge = 17

function getMaxBirthDateForAge(minAge = minApplicantAge) {
  const today = new Date()
  today.setFullYear(today.getFullYear() - minAge)
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const nationalityOptions = ['Venezolana', 'Extranjera', 'Doble nacionalidad']

const admissionOptions = [
  { value: 'opsu', label: 'Aspirante asignado por OPSU' },
  { value: 'directo', label: 'Ingreso directo / nuevo ingreso' },
  { value: 'equivalencia', label: 'Equivalencia o traslado' },
  { value: 'convenio', label: 'Convenio institucional' },
]

const highSchoolTypeOptions = [
  { value: 'publico', label: 'Publico' },
  { value: 'privado', label: 'Privado' },
  { value: 'tecnico', label: 'Tecnico' },
  { value: 'mision', label: 'Mision educativa / adulto' },
]

const documentFields = [
  {
    key: 'bachillerTitle',
    label: 'Titulo de bachiller',
    required: true,
    multiple: false,
    helpText: 'Adjunta una imagen legible (JPG/PNG/WEBP).',
  },
  {
    key: 'certifiedGrades',
    label: 'Notas certificadas',
    required: true,
    multiple: false,
    helpText: 'Adjunta una imagen legible (JPG/PNG/WEBP).',
  },
  {
    key: 'identityCard',
    label: 'Cedula de identidad o pasaporte',
    required: true,
    multiple: false,
    helpText: 'Copia ampliada y completamente legible (JPG/PNG/WEBP).',
  },
]

const namePattern = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/
const idPattern = /^\d{6,10}$/
const phonePattern = /^\d{10,11}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const alphaInputPattern = /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]/g

const alphaOnlyFields = new Set([
  'firstName',
  'middleName',
  'firstSurname',
  'secondSurname',
  'municipality',
  'parish',
])

const digitOnlyFields = new Set(['idNumber', 'phone', 'graduationYear'])

function createInitialFormState() {
  return {
    firstName: '',
    middleName: '',
    firstSurname: '',
    secondSurname: '',
    nationality: '',
    idType: 'V',
    idNumber: '',
    birthDate: '',
    email: '',
    phone: '',
    state: '',
    municipality: '',
    parish: '',
    address: '',
    admissionModality: '',
    careerId: '',
    highSchoolName: '',
    highSchoolType: '',
    graduationYear: '',
    agreeAccuracy: false,
    agreeDataUse: false,
  }
}

function createInitialFileState() {
  return documentFields.reduce((accumulator, field) => {
    accumulator[field.key] = []
    return accumulator
  }, {})
}

function formatFileSize(sizeInBytes) {
  if (sizeInBytes < 1024) {
    return `${sizeInBytes} B`
  }

  const sizeInKilobytes = sizeInBytes / 1024

  if (sizeInKilobytes < 1024) {
    return `${sizeInKilobytes.toFixed(1)} KB`
  }

  return `${(sizeInKilobytes / 1024).toFixed(1)} MB`
}

function getFieldId(name) {
  return `preregister-${name}`
}

function getInputRestriction(name) {
  if (alphaOnlyFields.has(name)) {
    return 'letters'
  }

  if (digitOnlyFields.has(name)) {
    return 'digits'
  }

  return null
}

function sanitizeInputValue(value, restriction) {
  if (restriction === 'letters') {
    return value.replace(alphaInputPattern, '')
  }

  if (restriction === 'digits') {
    return value.replace(/\D/g, '')
  }

  return value
}

function shouldBlockInputCharacter(data, restriction) {
  if (!data || data.length !== 1) {
    return false
  }

  if (restriction === 'letters') {
    return alphaInputPattern.test(data)
  }

  if (restriction === 'digits') {
    return /\D/.test(data)
  }

  return false
}

function focusFirstInvalidField(errors) {
  const fieldOrder = [
    'firstName',
    'middleName',
    'firstSurname',
    'secondSurname',
    'nationality',
    'idType',
    'idNumber',
    'birthDate',
    'email',
    'phone',
    'state',
    'municipality',
    'parish',
    'address',
    'admissionModality',
    'careerId',
    'highSchoolName',
    'highSchoolType',
    'graduationYear',
    ...documentFields.map((field) => field.key),
    'agreeAccuracy',
    'agreeDataUse',
  ]

  const firstInvalidField = fieldOrder.find((fieldName) => errors[fieldName])

  if (!firstInvalidField) {
    return
  }

  requestAnimationFrame(() => {
    const target = document.getElementById(getFieldId(firstInvalidField))

    target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    target?.focus?.({ preventScroll: true })
  })
}

function validateFiles(fieldKey, files, formData) {
  const field = documentFields.find((item) => item.key === fieldKey)

  if (!field) {
    return ''
  }

  if (files.length === 0) {
    return ''
  }

  if (files.some((file) => file.size > maxFileSize)) {
    return 'Cada archivo debe pesar menos de 6 MB.'
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  const allowedExt = /\.(jpe?g|png|webp)$/i
  if (files.some((file) => !(allowedTypes.includes(file.type) || (!file.type && allowedExt.test(file.name || ''))))) {
    return 'Solo se aceptan imagenes en formato JPG, PNG o WEBP.'
  }

  return ''
}

function validateForm(formData, fileData) {
  const errors = {}
  const trimmedFirstName = formData.firstName.trim()
  const trimmedMiddleName = formData.middleName.trim()
  const trimmedFirstSurname = formData.firstSurname.trim()
  const trimmedSecondSurname = formData.secondSurname.trim()
  const trimmedEmail = formData.email.trim()
  const trimmedPhone = formData.phone.trim()
  const trimmedAddress = formData.address.trim()
  const trimmedMunicipality = formData.municipality.trim()
  const trimmedParish = formData.parish.trim()
  const trimmedSchool = formData.highSchoolName.trim()
  const graduationYear = Number(formData.graduationYear)

  if (trimmedFirstName.length < 2 || trimmedFirstName.length > 30 || !namePattern.test(trimmedFirstName)) {
    errors.firstName = 'Ingresa un nombre valido (entre 2 y 30 letras, sin numeros ni simbolos).'
  }

  if (trimmedMiddleName && (trimmedMiddleName.length < 2 || trimmedMiddleName.length > 30 || !namePattern.test(trimmedMiddleName))) {
    errors.middleName = 'Ingresa un segundo nombre valido (entre 2 y 30 letras).'
  }

  if (trimmedFirstSurname.length < 2 || trimmedFirstSurname.length > 30 || !namePattern.test(trimmedFirstSurname)) {
    errors.firstSurname = 'Ingresa el primer apellido correctamente (entre 2 y 30 letras).'
  }

  if (trimmedSecondSurname && (trimmedSecondSurname.length < 2 || trimmedSecondSurname.length > 30 || !namePattern.test(trimmedSecondSurname))) {
    errors.secondSurname = 'Ingresa el segundo apellido correctamente (entre 2 y 30 letras).'
  }

  if (!formData.nationality) {
    errors.nationality = 'Selecciona la nacionalidad del aspirante.'
  }

  if (!['V', 'E', 'P'].includes(formData.idType)) {
    errors.idType = 'Selecciona un tipo de documento valido.'
  }

  if (!idPattern.test(formData.idNumber.trim())) {
    errors.idNumber = 'La cedula o documento debe tener entre 6 y 10 digitos.'
  }

  if (!formData.birthDate) {
    errors.birthDate = 'Indica la fecha de nacimiento.'
  } else {
    const parts = formData.birthDate.split('-').map(Number)
    const [birthYear, birthMonth, birthDay] = parts
    const birthDateObj = new Date(birthYear, (birthMonth || 1) - 1, birthDay || 1)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n)) || birthYear < 1920) {
      errors.birthDate = 'Ingresa una fecha de nacimiento valida.'
    } else if (birthDateObj > today) {
      errors.birthDate = 'La fecha de nacimiento no puede estar en el futuro.'
    } else {
      let age = today.getFullYear() - birthYear
      const monthDiff = (today.getMonth() + 1) - birthMonth
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDay)) {
        age--
      }
      if (age < minApplicantAge) {
        errors.birthDate = `El aspirante debe tener al menos ${minApplicantAge} años de edad.`
      }
    }
  }

  if (!emailPattern.test(trimmedEmail)) {
    errors.email = 'Ingresa un correo electronico valido.'
  }

  if (!phonePattern.test(trimmedPhone)) {
    errors.phone = 'Ingresa un numero telefonico de 10 u 11 digitos.'
  }

  if (!formData.state) {
    errors.state = 'Selecciona el estado de residencia.'
  }

  if (!formData.municipality) {
    errors.municipality = 'Indica el municipio de residencia.'
  }

  if (!formData.parish) {
    errors.parish = 'Indica la parroquia o sector.'
  }

  if (trimmedAddress.length < 10) {
    errors.address = 'La direccion debe describirse con mayor detalle.'
  }

  if (!formData.admissionModality) {
    errors.admissionModality = 'Selecciona la modalidad de ingreso.'
  }

  if (!formData.careerId) {
    errors.careerId = 'Selecciona la carrera de interes.'
  }

  if (trimmedSchool.length < 4) {
    errors.highSchoolName = 'Indica el nombre completo del liceo o institucion.'
  }

  if (!formData.highSchoolType) {
    errors.highSchoolType = 'Selecciona el tipo de institucion de procedencia.'
  }

  if (!Number.isInteger(graduationYear) || graduationYear < 1990 || graduationYear > currentYear) {
    errors.graduationYear = `Indica un ano entre 1990 y ${currentYear}.`
  }

  if (!formData.agreeAccuracy) {
    errors.agreeAccuracy = 'Debes confirmar que los datos son correctos.'
  }

  if (!formData.agreeDataUse) {
    errors.agreeDataUse = 'Debes autorizar el uso de los datos para el proceso academico.'
  }

  documentFields.forEach((field) => {
    const fileError = validateFiles(field.key, fileData[field.key], formData)

    if (fileError) {
      errors[field.key] = fileError
    }
  })

  return errors
}

function TextField({
  label,
  name,
  value,
  onChange,
  error,
  helpText,
  required = false,
  type = 'text',
  inputMode,
  autoComplete,
  placeholder,
  maxLength,
  min,
  max,
}) {
  const restriction = getInputRestriction(name)
  const describedBy = [helpText ? `${getFieldId(name)}-help` : null, error ? `${getFieldId(name)}-error` : null]
    .filter(Boolean)
    .join(' ')

  const handleBeforeInput = (event) => {
    if (shouldBlockInputCharacter(event.data, restriction)) {
      event.preventDefault()
    }
  }

  const handleChange = (event) => {
    const sanitizedValue = sanitizeInputValue(event.target.value, restriction)

    if (sanitizedValue === event.target.value) {
      onChange(event)
      return
    }

    onChange({
      ...event,
      target: {
        ...event.target,
        value: sanitizedValue,
      },
    })
  }

  return (
    <label className={`field ${error ? 'field--error' : ''}`} htmlFor={getFieldId(name)}>
      <span className="field-label">
        {label}
        {required ? <span className="field-required" aria-hidden="true">*</span> : null}
      </span>
      <input
        id={getFieldId(name)}
        name={name}
        type={type}
        value={value}
        onBeforeInput={handleBeforeInput}
        onChange={handleChange}
        autoComplete={autoComplete}
        inputMode={inputMode ?? (restriction === 'digits' ? 'numeric' : 'text')}
        pattern={restriction === 'digits' ? '[0-9]*' : undefined}
        placeholder={placeholder}
        maxLength={maxLength}
        min={min}
        max={max}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
      />
      {helpText ? (
        <small id={`${getFieldId(name)}-help`} className="field-help">
          {helpText}
        </small>
      ) : null}
      {error ? (
        <small id={`${getFieldId(name)}-error`} className="field-error" role="alert">
          {error}
        </small>
      ) : null}
    </label>
  )
}

function SelectField({ label, name, value, onChange, error, helpText, required = false, options, placeholder }) {
  const describedBy = [helpText ? `${getFieldId(name)}-help` : null, error ? `${getFieldId(name)}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <label className={`field ${error ? 'field--error' : ''}`} htmlFor={getFieldId(name)}>
      <span className="field-label">
        {label}
        {required ? <span className="field-required" aria-hidden="true">*</span> : null}
      </span>
      <select
        id={getFieldId(name)}
        name={name}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
      >
        <option value="">{placeholder ?? 'Selecciona una opcion'}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {helpText ? (
        <small id={`${getFieldId(name)}-help`} className="field-help">
          {helpText}
        </small>
      ) : null}
      {error ? (
        <small id={`${getFieldId(name)}-error`} className="field-error" role="alert">
          {error}
        </small>
      ) : null}
    </label>
  )
}

function TextareaField({ label, name, value, onChange, error, helpText, required = false, placeholder, maxLength }) {
  const describedBy = [helpText ? `${getFieldId(name)}-help` : null, error ? `${getFieldId(name)}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <label className={`field field--full ${error ? 'field--error' : ''}`} htmlFor={getFieldId(name)}>
      <span className="field-label">
        {label}
        {required ? <span className="field-required" aria-hidden="true">*</span> : null}
      </span>
      <textarea
        id={getFieldId(name)}
        name={name}
        value={value}
        onChange={onChange}
        rows={4}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
      />
      {helpText ? (
        <small id={`${getFieldId(name)}-help`} className="field-help">
          {helpText}
        </small>
      ) : null}
      {error ? (
        <small id={`${getFieldId(name)}-error`} className="field-error" role="alert">
          {error}
        </small>
      ) : null}
    </label>
  )
}

function CheckboxField({ label, name, checked, onChange, error, helpText, required = false }) {
  const describedBy = [helpText ? `${getFieldId(name)}-help` : null, error ? `${getFieldId(name)}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={`checkbox-field ${error ? 'field--error' : ''}`}>
      <label htmlFor={getFieldId(name)}>
        <input
          id={getFieldId(name)}
          name={name}
          type="checkbox"
          checked={checked}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
        />
        <span>
          {label}
          {required ? <span className="field-required" aria-hidden="true">*</span> : null}
        </span>
      </label>
      {helpText ? (
        <small id={`${getFieldId(name)}-help`} className="field-help">
          {helpText}
        </small>
      ) : null}
      {error ? (
        <small id={`${getFieldId(name)}-error`} className="field-error" role="alert">
          {error}
        </small>
      ) : null}
    </div>
  )
}

function FileField({ label, name, files, onChange, onRemove, error, helpText, required = false, multiple = false }) {
  const [previews, setPreviews] = useState([])
  const [previewIndex, setPreviewIndex] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])

  const isPreviewOpen = previewIndex !== null && Boolean(previews[previewIndex])

  useEffect(() => {
    if (!isPreviewOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPreviewIndex(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPreviewOpen])

  const handleRemoveFile = (indexToRemove) => {
    const remaining = files.filter((_, idx) => idx !== indexToRemove)

    if (inputRef.current) {
      if (remaining.length === 0) {
        inputRef.current.value = ''
      } else if (typeof DataTransfer !== 'undefined') {
        try {
          const dt = new DataTransfer()
          remaining.forEach((file) => dt.items.add(file))
          inputRef.current.files = dt.files
        } catch {
          inputRef.current.value = ''
        }
      } else {
        inputRef.current.value = ''
      }
    }

    setPreviewIndex((current) => {
      if (current === null) return null
      if (current === indexToRemove) return null
      return current > indexToRemove ? current - 1 : current
    })

    if (typeof onRemove === 'function') {
      onRemove(name, indexToRemove)
    }
  }

  const describedBy = [helpText ? `${getFieldId(name)}-help` : null, error ? `${getFieldId(name)}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={`file-field ${error ? 'field--error' : ''}`}>
      <label htmlFor={getFieldId(name)}>
        <span className="field-label">
          {label}
          {required ? <span className="field-required" aria-hidden="true">*</span> : null}
        </span>
        <input
          ref={inputRef}
          id={getFieldId(name)}
          name={name}
          type="file"
          accept={fileAccept}
          multiple={multiple}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
        />
      </label>
      {helpText ? (
        <small id={`${getFieldId(name)}-help`} className="field-help">
          {helpText}
        </small>
      ) : null}
      {files.length > 0 ? (
        <div className="file-preview-grid" aria-label={`Archivos cargados para ${label}`}>
          {files.map((file, index) => (
            <div className="file-preview-card" key={`${file.name}-${file.size}-${index}`}>
              <button
                type="button"
                className="file-preview-remove"
                aria-label={`Quitar ${file.name}`}
                title="Quitar imagen"
                onClick={(event) => {
                  event.stopPropagation()
                  handleRemoveFile(index)
                }}
              >
                ✕
              </button>
              <img
                className="file-preview-img"
                src={previews[index]}
                alt={file.name}
                loading="lazy"
                onClick={() => setPreviewIndex(index)}
                style={{ cursor: 'pointer' }}
              />
              <div className="file-preview-info">
                <span className="file-preview-name" title={file.name}>{file.name}</span>
                <span className="file-preview-size">{formatFileSize(file.size)}</span>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {error ? (
        <small id={`${getFieldId(name)}-error`} className="field-error" role="alert">
          {error}
        </small>
      ) : null}

      {isPreviewOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Vista previa de ${files[previewIndex]?.name || 'imagen'}`}
            style={{
              position: 'fixed',
              inset: 0,
              width: '100vw',
              height: '100vh',
              zIndex: 999999,
              background: 'rgba(5, 17, 36, 0.92)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              display: 'flex',
              flexDirection: 'column',
              padding: '16px',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                width: '100%',
                maxWidth: '1200px',
                margin: '0 auto 12px',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  fontSize: '0.92rem',
                  color: '#f8fafc',
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={files[previewIndex]?.name}
              >
                {files[previewIndex]?.name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                <button
                  type="button"
                  style={{
                    background: 'rgba(220, 38, 38, 0.9)',
                    border: '1px solid rgba(254, 202, 202, 0.35)',
                    color: '#ffffff',
                    borderRadius: '999px',
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                  onClick={() => handleRemoveFile(previewIndex)}
                >
                  Quitar imagen
                </button>
                <button
                  type="button"
                  aria-label="Cerrar vista previa"
                  style={{
                    background: 'rgba(255, 255, 255, 0.16)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    color: '#ffffff',
                    borderRadius: '50%',
                    width: 40,
                    height: 40,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    fontSize: 20,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                  onClick={() => setPreviewIndex(null)}
                >
                  ✕
                </button>
              </div>
            </div>
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
              }}
            >
              <img
                src={previews[previewIndex]}
                alt={files[previewIndex]?.name}
                style={{
                  maxWidth: '94vw',
                  maxHeight: 'calc(100vh - 96px)',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: '12px',
                  boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)',
                }}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

export default function Admissions() {
  const { content } = useSiteData()
  const [formData, setFormData] = useState(() => createInitialFormState())
  const [fileData, setFileData] = useState(() => createInitialFileState())
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [submission, setSubmission] = useState(null)
  const [isPreregistrationOpen, setIsPreregistrationOpen] = useState(false)
  const [enrollmentOpen, setEnrollmentOpen] = useState(false)
  const [openPeriods, setOpenPeriods] = useState([])
  const [enrollmentLoading, setEnrollmentLoading] = useState(true)
  const [catalogs, setCatalogs] = useState({
    states: [],
    municipalities: [],
    parishes: [],
    careers: [],
    semesters: [],
  })
  const [catalogError, setCatalogError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [documentUploading, setDocumentUploading] = useState(false)
  const submitLockRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    async function loadOpenPeriods() {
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
          setEnrollmentOpen(activeOpen.length > 0)
        }
      } catch {
        try {
          const period = await fetchFromApi('/periods/active')
          const isOpen =
            String(period?.period_status || '').trim().toLowerCase() === 'activo' &&
            String(period?.enrollment_status || '').trim().toLowerCase() === 'abierta'
          if (!cancelled) {
            setOpenPeriods(isOpen && period ? [period] : [])
            setEnrollmentOpen(isOpen)
          }
        } catch {
          if (!cancelled) {
            setOpenPeriods([])
            setEnrollmentOpen(false)
          }
        }
      } finally {
        if (!cancelled) {
          setEnrollmentLoading(false)
        }
      }
    }

    loadOpenPeriods()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadCatalogs() {
      try {
        const [states, careers, semesters] = await Promise.all([
          requestJson('/states'),
          requestJson('/careers'),
          requestJson('/semesters'),
        ])

        if (cancelled) {
          return
        }

        setCatalogs((current) => ({
          ...current,
          states,
          careers,
          semesters,
        }))
        setCatalogError('')
      } catch (error) {
        if (cancelled) {
          return
        }

        setCatalogError('No se pudieron cargar los catalogos institucionales. Intenta recargar la pagina.')
      }
    }

    loadCatalogs()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    if (!formData.state) {
      setCatalogs((current) => ({
        ...current,
        municipalities: [],
        parishes: [],
      }))
      return undefined
    }

    async function loadMunicipalities() {
      try {
        const municipalities = await requestJson(`/municipalities?id_state=${formData.state}`)

        if (cancelled) {
          return
        }

        setCatalogs((current) => ({
          ...current,
          municipalities,
          parishes: [],
        }))
        setCatalogError('')
      } catch (error) {
        if (cancelled) {
          return
        }

        setCatalogs((current) => ({
          ...current,
          municipalities: [],
          parishes: [],
        }))
        setCatalogError('No se pudieron cargar los municipios del estado seleccionado.')
      }
    }

    loadMunicipalities()

    return () => {
      cancelled = true
    }
  }, [formData.state])

  useEffect(() => {
    let cancelled = false

    if (!formData.municipality) {
      setCatalogs((current) => ({
        ...current,
        parishes: [],
      }))
      return undefined
    }

    async function loadParishes() {
      try {
        const parishes = await requestJson(`/parishes?id_municipality=${formData.municipality}`)

        if (cancelled) {
          return
        }

        setCatalogs((current) => ({
          ...current,
          parishes,
        }))
        setCatalogError('')
      } catch (error) {
        if (cancelled) {
          return
        }

        setCatalogs((current) => ({
          ...current,
          parishes: [],
        }))
        setCatalogError('No se pudieron cargar las parroquias del municipio seleccionado.')
      }
    }

    loadParishes()

    return () => {
      cancelled = true
    }
  }, [formData.municipality])

  const handleInputChange = (event) => {
    const { name, type, value, checked } = event.target

    setFormData((current) => ({
      ...current,
      ...(name === 'state' ? { municipality: '', parish: '' } : {}),
      ...(name === 'municipality' ? { parish: '' } : {}),
      [name]: type === 'checkbox' ? checked : value,
    }))

    setStatus(null)
  }

  const handleFileChange = (event) => {
    const { name, files } = event.target

    setFileData((current) => ({
      ...current,
      [name]: Array.from(files ?? []),
    }))

    setErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })

    setStatus(null)
  }

  const handleFileRemove = (fieldName, indexToRemove) => {
    setFileData((current) => ({
      ...current,
      [fieldName]: (current[fieldName] ?? []).filter((_, idx) => idx !== indexToRemove),
    }))

    setErrors((current) => {
      if (!current[fieldName]) return current
      const next = { ...current }
      delete next[fieldName]
      return next
    })

    setStatus(null)
  }

  const handleReset = () => {
    if (submitLockRef.current || isSubmitting || documentUploading) return
    setFormData(createInitialFormState())
    setFileData(createInitialFileState())
    setErrors({})
    setStatus(null)
    setSubmission(null)
  }

  const togglePreregistration = () => {
    setIsPreregistrationOpen((current) => !current)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (submitLockRef.current || isSubmitting || documentUploading || submission) {
      return
    }

    const nextErrors = validateForm(formData, fileData)

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors)
      setStatus({ type: 'error', message: 'Revisa los campos resaltados antes de continuar.' })
      setSubmission(null)
      return
    }

    submitLockRef.current = true
    setIsSubmitting(true)

    const aspirantName = [
      formData.firstName,
      formData.middleName,
      formData.firstSurname,
      formData.secondSurname,
    ]
      .map((value) => value.trim())
      .filter(Boolean)
      .join(' ')

    const selectedModality = admissionOptions.find((item) => item.value === formData.admissionModality)?.label ?? 'No definido'
    const selectedCareer = catalogs.careers.find((item) => String(item.id_career) === formData.careerId)
    const selectedState = catalogs.states.find((item) => String(item.id_state) === formData.state)
    const selectedMunicipality = catalogs.municipalities.find((item) => String(item.id_municipality) === formData.municipality)
    const selectedParish = catalogs.parishes.find((item) => String(item.id_parish) === formData.parish)
    const selectedHighSchoolType = highSchoolTypeOptions.find((item) => item.value === formData.highSchoolType)?.label ?? formData.highSchoolType
    const uploadedDocuments = documentFields
      .filter((field) => fileData[field.key].length > 0)
      .map((field) => `${field.label}: ${fileData[field.key].length} archivo(s)`)

    const payload = {
      first_name: formData.firstName.trim(),
      second_name: formData.middleName.trim() || undefined,
      first_lastname: formData.firstSurname.trim(),
      second_lastname: formData.secondSurname.trim() || undefined,
      nationality: formData.nationality,
      document_type: formData.idType,
      document_id: formData.idNumber.trim(),
      birth_date: formData.birthDate,
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      id_state: Number(formData.state),
      id_municipality: Number(formData.municipality),
      id_parish: Number(formData.parish),
      full_address: formData.address.trim(),
      entry_mode: selectedModality,
      id_career: Number(formData.careerId),
      id_semester: 1,
      inst_procedencia: formData.highSchoolName.trim(),
      inst_type: selectedHighSchoolType,
      grad_year: Number(formData.graduationYear),
      status_pre: 'Pendiente',
      confirmo_info: formData.agreeAccuracy,
      autorizo_datos: formData.agreeDataUse,
    }

    try {
      const savedPreRegistration = await requestJson('/pre-registrations', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      const idPre = savedPreRegistration?.id_pre
      let uploadSuccess = 0
      let uploadErrors = []

      if (idPre) {
        setDocumentUploading(true)
        setStatus({ type: 'info', message: 'Pre-registro guardado. Subiendo documentos...' })

        for (const field of documentFields) {
          const files = fileData[field.key]
          if (!files || files.length === 0) continue

          for (const file of files) {
            try {
              const formData = new FormData()
              formData.append('file', file)
              formData.append('id_pre', String(idPre))
              formData.append('document_type', field.label)

              const response = await fetch(`${apiConfig.baseURL}/pre-documents/upload`, {
                method: 'POST',
                body: formData,
              })

              if (!response.ok) {
                const errData = await response.json().catch(() => ({}))
                throw new Error(errData.message || `Error ${response.status}`)
              }

              uploadSuccess++
            } catch (err) {
              uploadErrors.push(`${field.label}: ${err.message}`)
            }
          }
        }

        setDocumentUploading(false)
      }

      const docMsg = uploadSuccess > 0
        ? `${uploadSuccess} documento(s) subido(s) correctamente.`
        : ''

      const warnMsg = uploadErrors.length > 0
        ? ` Errores: ${uploadErrors.join('; ')}`
        : ''

      setStatus({
        type: uploadErrors.length > 0 ? 'warning' : 'success',
        message: `Pre-registro enviado correctamente.${docMsg ? ' ' + docMsg : ''}${warnMsg}`,
      })
      setSubmission({
        recordId: savedPreRegistration?.verification_code ?? 'N/A',
        aspirantName,
        documentId: `${formData.idType}-${formData.idNumber.trim()}`,
        modality: selectedModality,
        career: selectedCareer
          ? `${selectedCareer.name_career} (${selectedCareer.academic_regime || 'Semestral'})`
          : 'No definido',
        state: selectedState?.name_state ?? 'No definido',
        municipality: selectedMunicipality?.name_municipality ?? 'No definido',
        parish: selectedParish?.name_parish ?? 'No definido',
        school: formData.highSchoolName.trim(),
        createdAt: savedPreRegistration?.created_at
          ? new Date(savedPreRegistration.created_at).toLocaleString('es-VE', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
          : new Date().toLocaleString('es-VE', {
            dateStyle: 'medium',
            timeStyle: 'short',
          }),
        uploadedDocuments,
      })
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.message || 'No se pudo guardar el pre-registro.',
      })
      setSubmission(null)
    } finally {
      submitLockRef.current = false
      setIsSubmitting(false)
      setDocumentUploading(false)
    }
  }

  const requirements = content?.admissions?.requirements ?? []

  return (
    <section className="section admissions-page">
      <div className="container stack admissions-layout">
        <header className="page-header fade-in">
          <h1>Admisiones y requisitos</h1>
          <p>{content?.admissions?.intro}</p>
        </header>

        <div className="admissions-grid">
          <div className="stack">
            <article className="card fade-in">
              <h3>Antes de iniciar el preregistro</h3>
              <ul>
                <li>Ten a mano tus documentos escaneados en imagen JPG, PNG o WEBP.</li>
                <li>Verifica nombres, cedula, correo y telefono antes de enviar.</li>
                <li>Si eres asignado por OPSU, prepara tambien la constancia o planilla.</li>
                <li>En equivalencias o traslado, adjunta soportes academicos adicionales.</li>
              </ul>
            </article>

            <article className="card fade-in">
              <h3>Requisitos de nuevo ingreso</h3>
              <ReadMoreList items={requirements} initialVisible={4}>
                <p>
                  Para documentos oficiales, consulta la publicación institucional y los
                  avisos vigentes.
                </p>
              </ReadMoreList>
            </article>
          </div>

          {enrollmentLoading ? (
            <section className="preregistration-wrap fade-in">
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <p>Cargando informaci&oacute;n de inscripciones...</p>
              </div>
            </section>
          ) : enrollmentOpen ? (
            <section className="preregistration-wrap fade-in">
              <div className="preregistration-header card">
                <div className="form-intro">
                  <span className="badge">Preinscripcion en linea</span>
                  <h2>Formulario de preregistro</h2>
                  <p>
                    Completa este formulario con informacion exacta. Cada campo esta validado
                    para reducir errores comunes en el proceso de admision.
                  </p>
                  {openPeriods.length > 0 ? (
                    <p style={{ marginTop: '0.5rem', fontWeight: 600 }}>
                      Per&iacute;odo activo con inscripciones abiertas:{' '}
                      {openPeriods
                        .map((p) => `${p.name_period} (${p.period_type || 'Semestral'})`)
                        .join(' · ')}
                    </p>
                  ) : null}
                </div>

                <button
                  className="btn btn-primary preregistration-toggle"
                  type="button"
                  onClick={togglePreregistration}
                  aria-expanded={isPreregistrationOpen}
                  aria-controls="preregistration-panel"
                >
                  {isPreregistrationOpen ? 'Ocultar preregistro' : 'Abrir preregistro'}
                </button>
              </div>

              {isPreregistrationOpen ? (
                <form id="preregistration-panel" className="card form-shell fade-in" onSubmit={handleSubmit} onReset={handleReset} noValidate>
                  {status ? <div className={`status-banner status-banner--${status.type}`}>{status.message}</div> : null}
                  {catalogError ? <div className="status-banner status-banner--error">{catalogError}</div> : null}

                  <section className="form-section">
                    <h3>Datos personales</h3>
                    <div className="form-grid">
                      <TextField
                        label="Primer nombre"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        error={errors.firstName}
                        required
                        autoComplete="given-name"
                        placeholder="Ej. Maria (2–30 letras)"
                        maxLength={30}
                      />
                      <TextField
                        label="Segundo nombre"
                        name="middleName"
                        value={formData.middleName}
                        onChange={handleInputChange}
                        error={errors.middleName}
                        autoComplete="additional-name"
                        placeholder="Opcional (máx 30 letras)"
                        maxLength={30}
                      />
                      <TextField
                        label="Primer apellido"
                        name="firstSurname"
                        value={formData.firstSurname}
                        onChange={handleInputChange}
                        error={errors.firstSurname}
                        required
                        autoComplete="family-name"
                        placeholder="Ej. Perez (2–30 letras)"
                        maxLength={30}
                      />
                      <TextField
                        label="Segundo apellido"
                        name="secondSurname"
                        value={formData.secondSurname}
                        onChange={handleInputChange}
                        error={errors.secondSurname}
                        autoComplete="family-name"
                        placeholder="Opcional (máx 30 letras)"
                        maxLength={30}
                      />
                      <SelectField
                        label="Nacionalidad"
                        name="nationality"
                        value={formData.nationality}
                        onChange={handleInputChange}
                        error={errors.nationality}
                        options={nationalityOptions.map((value) => ({ value, label: value }))}
                        placeholder="Selecciona la nacionalidad"
                        required
                      />
                      <div className="field field--split">
                        <label className="field" htmlFor={getFieldId('idType')}>
                          <span className="field-label">
                            Tipo de documento
                            <span className="field-required" aria-hidden="true">*</span>
                          </span>
                          <select
                            id={getFieldId('idType')}
                            name="idType"
                            value={formData.idType}
                            onChange={handleInputChange}
                            aria-invalid={Boolean(errors.idType)}
                          >
                            <option value="V">V</option>
                            <option value="E">E</option>
                            <option value="P">P</option>
                          </select>
                          {errors.idType ? (
                            <small className="field-error" role="alert">
                              {errors.idType}
                            </small>
                          ) : null}
                        </label>
                        <TextField
                          label="Numero de documento"
                          name="idNumber"
                          value={formData.idNumber}
                          onChange={handleInputChange}
                          error={errors.idNumber}
                          required
                          inputMode="numeric"
                          placeholder="Solo digitos"
                          maxLength={10}
                        />
                      </div>
                      <TextField
                        label="Fecha de nacimiento"
                        name="birthDate"
                        value={formData.birthDate}
                        onChange={handleInputChange}
                        error={errors.birthDate}
                        required
                        type="date"
                        min="1920-01-01"
                        max={getMaxBirthDateForAge(minApplicantAge)}
                      />
                      <TextField
                        label="Correo electronico"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        error={errors.email}
                        required
                        type="email"
                        autoComplete="email"
                        placeholder="nombre@correo.com"
                        maxLength={100}
                      />
                      <TextField
                        label="Telefono principal"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        error={errors.phone}
                        required
                        inputMode="numeric"
                        autoComplete="tel"
                        placeholder="0412xxxxxxx"
                        maxLength={11}
                      />
                    </div>
                  </section>

                  <section className="form-section">
                    <h3>Residencia y contacto</h3>
                    <div className="form-grid">
                      <SelectField
                        label="Estado"
                        name="state"
                        value={formData.state}
                        onChange={handleInputChange}
                        error={errors.state}
                        options={catalogs.states.map((item) => ({ value: String(item.id_state), label: item.name_state }))}
                        placeholder="Selecciona el estado"
                        required
                      />
                      <SelectField
                        label="Municipio"
                        name="municipality"
                        value={formData.municipality}
                        onChange={handleInputChange}
                        error={errors.municipality}
                        options={catalogs.municipalities.map((item) => ({ value: String(item.id_municipality), label: item.name_municipality }))}
                        placeholder={formData.state ? 'Selecciona el municipio' : 'Primero selecciona el estado'}
                        required
                      />
                      <SelectField
                        label="Parroquia o sector"
                        name="parish"
                        value={formData.parish}
                        onChange={handleInputChange}
                        error={errors.parish}
                        options={catalogs.parishes.map((item) => ({ value: String(item.id_parish), label: item.name_parish }))}
                        placeholder={formData.municipality ? 'Selecciona la parroquia' : 'Primero selecciona el municipio'}
                        required
                      />
                      <TextField
                        label="Direccion completa"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        error={errors.address}
                        required
                        autoComplete="street-address"
                        placeholder="Calle, casa, referencia, urbanizacion"
                        maxLength={160}
                      />
                    </div>
                  </section>

                  <section className="form-section">
                    <h3>Perfil academico</h3>
                    <div className="form-grid">
                      <SelectField
                        label="Modalidad de ingreso"
                        name="admissionModality"
                        value={formData.admissionModality}
                        onChange={handleInputChange}
                        error={errors.admissionModality}
                        options={admissionOptions}
                        placeholder="Selecciona la modalidad"
                        required
                        helpText="La modalidad define documentos adicionales y el flujo de revision."
                      />
                      <SelectField
                        label="Carrera"
                        name="careerId"
                        value={formData.careerId}
                        onChange={handleInputChange}
                        error={errors.careerId}
                        options={catalogs.careers
                          .filter((item) => {
                            if (item.is_active === false) return false
                            if (openPeriods.length === 0) return true
                            const openRegimes = openPeriods.map((p) =>
                              String(p.period_type || 'Semestral').trim().toLowerCase()
                            )
                            const careerRegime = String(item.academic_regime || 'Semestral')
                              .trim()
                              .toLowerCase()
                            return openRegimes.includes(careerRegime)
                          })
                          .map((item) => ({
                            value: String(item.id_career),
                            label: `${item.name_career} (${item.academic_regime || 'Semestral'})`,
                          }))}
                        placeholder="Selecciona la carrera"
                        required
                      />
                      <TextField
                        label="Institucion de procedencia"
                        name="highSchoolName"
                        value={formData.highSchoolName}
                        onChange={handleInputChange}
                        error={errors.highSchoolName}
                        required
                        placeholder="Nombre del liceo o escuela tecnica"
                        maxLength={100}
                      />
                      <SelectField
                        label="Tipo de institucion"
                        name="highSchoolType"
                        value={formData.highSchoolType}
                        onChange={handleInputChange}
                        error={errors.highSchoolType}
                        options={highSchoolTypeOptions}
                        placeholder="Selecciona el tipo"
                        required
                      />
                      <TextField
                        label="Ano de egreso"
                        name="graduationYear"
                        value={formData.graduationYear}
                        onChange={handleInputChange}
                        error={errors.graduationYear}
                        required
                        inputMode="numeric"
                        placeholder={`${currentYear}`}
                        maxLength={4}
                      />
                    </div>
                  </section>

                  <section className="form-section">
                    <h3>Carga de documentos</h3>
                    <p className="field-help">
                      Sube imagenes legibles en formato JPG, PNG o WEBP. Se aplican validaciones de peso,
                      formato y obligatoriedad segun la modalidad.
                    </p>
                    <div className="file-grid">
                      {documentFields.map((field) => (
                        <FileField
                          key={field.key}
                          label={field.label}
                          name={field.key}
                          files={fileData[field.key]}
                          onChange={handleFileChange}
                          onRemove={handleFileRemove}
                          error={errors[field.key]}
                          helpText={field.helpText}
                          required={false}
                          multiple={field.multiple}
                        />
                      ))}
                    </div>
                  </section>

                  <section className="form-section">
                    <h3>Declaracion del aspirante</h3>
                    <div className="stack">
                      <CheckboxField
                        label="Confirmo que la informacion suministrada es verdadera y verificable."
                        name="agreeAccuracy"
                        checked={formData.agreeAccuracy}
                        onChange={handleInputChange}
                        error={errors.agreeAccuracy}
                        required
                      />
                      <CheckboxField
                        label="Autorizo el uso de mis datos para fines academicos y administrativos del proceso de admision."
                        name="agreeDataUse"
                        checked={formData.agreeDataUse}
                        onChange={handleInputChange}
                        error={errors.agreeDataUse}
                        helpText="Sin esta autorizacion no es posible avanzar con el preregistro."
                        required
                      />
                    </div>
                  </section>

                  <div className="form-actions">
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={isSubmitting || documentUploading || Boolean(submission)}
                    >
                      {documentUploading
                        ? 'Subiendo documentos...'
                        : isSubmitting
                          ? 'Guardando preregistro...'
                          : submission
                            ? 'Preregistro guardado'
                            : 'Guardar preregistro'}
                    </button>
                    <button
                      className="btn btn-secondary"
                      type="reset"
                      disabled={isSubmitting || documentUploading}
                    >
                      {submission ? 'Nuevo preregistro' : 'Limpiar formulario'}
                    </button>
                  </div>

                  {submission ? (
                    <aside className="submission-summary" aria-live="polite">
                      <h3>Resumen del preregistro guardado</h3>
                      <dl>
                        <div>
                          <dt>Código de pre-registro</dt>
                          <dd>{submission.recordId}</dd>
                        </div>
                        <div>
                          <dt>Aspirante</dt>
                          <dd>{submission.aspirantName}</dd>
                        </div>
                        <div>
                          <dt>Documento</dt>
                          <dd>{submission.documentId}</dd>
                        </div>
                        <div>
                          <dt>Modalidad</dt>
                          <dd>{submission.modality}</dd>
                        </div>
                        <div>
                          <dt>Carrera</dt>
                          <dd>{submission.career}</dd>
                        </div>
                        <div>
                          <dt>Estado</dt>
                          <dd>{submission.state}</dd>
                        </div>
                        <div>
                          <dt>Municipio</dt>
                          <dd>{submission.municipality}</dd>
                        </div>
                        <div>
                          <dt>Parroquia</dt>
                          <dd>{submission.parish}</dd>
                        </div>
                        <div>
                          <dt>Institucion de procedencia</dt>
                          <dd>{submission.school}</dd>
                        </div>
                        <div>
                          <dt>Fecha de validacion</dt>
                          <dd>{submission.createdAt}</dd>
                        </div>
                      </dl>
                      <div>
                        <strong>Documentos cargados</strong>
                        {submission.uploadedDocuments.length > 0 ? (
                          <ul>
                            {submission.uploadedDocuments.map((document) => (
                              <li key={document}>{document}</li>
                            ))}
                          </ul>
                        ) : (
                          <p>No se detectaron documentos cargados.</p>
                        )}
                      </div>
                    </aside>
                  ) : null}
                </form>
              ) : (
                <div id="preregistration-panel" className="card preregistration-closed">
                  <p>
                    El preregistro se encuentra oculto. Presiona el boton para desplegar el
                    formulario completo con validaciones y carga de documentos.
                  </p>
                </div>
              )}
            </section>
          ) : (
            <section className="preregistration-wrap fade-in">
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <span className="badge" style={{ marginBottom: '1rem', display: 'inline-block' }}>Inscripciones cerradas</span>
                <h2>Matr&iacute;cula no disponible</h2>
                <p>Actualmente las inscripciones no est&aacute;n abiertas. Vuelve a consultar cuando se active el per&iacute;odo de admisi&oacute;n.</p>
              </div>
            </section>
          )}
        </div>
      </div>
    </section>
  )
}
