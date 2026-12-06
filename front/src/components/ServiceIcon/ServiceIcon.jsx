import './ServiceIcon.css'

function ServiceIcon({ kind }) {
  const paths = {
    print: (
      <>
        <path d="M14 5h14l7 7v29H14z" />
        <path d="M28 5v8h7M19 22h11M19 28h11M19 34h8" />
      </>
    ),
    finish: (
      <>
        <path d="M15 7h18v34H15zM20 14h8M20 21h8M20 28h8" />
        <circle cx="11" cy="14" r="1.5" />
        <circle cx="11" cy="24" r="1.5" />
        <circle cx="11" cy="34" r="1.5" />
      </>
    ),
    design: (
      <>
        <path d="M9 35 31 13l5 5-22 22-7 2zM28 16l5 5M10 11h10M10 17h6" />
        <path d="M26 37h12M30 31h8" />
      </>
    ),
    large: (
      <>
        <path d="M7 10h34v28H7zM12 32l8-9 6 6 5-7 7 10z" />
        <circle cx="30" cy="17" r="2.5" />
      </>
    ),
    custom: (
      <>
        <path d="M10 13h28l-3 27H13zM10 13l-2-5h-4M38 17h3a5 5 0 0 1 0 10h-4" />
        <path d="m24 19 1.8 4 4.2.5-3.1 2.8.8 4.2-3.7-2.1-3.7 2.1.8-4.2-3.1-2.8 4.2-.5z" />
      </>
    ),
  }

  return (
    <svg className="service-icon-art" viewBox="0 0 48 48" aria-hidden="true">
      {paths[kind]}
    </svg>
  )
}

export default ServiceIcon
