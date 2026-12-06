import './BrandMark.css'

function BrandMark({ className = '' }) {
  return (
    <span className={`brand-mark ${className}`} aria-hidden="true">
      <img src="/logo.png" alt="" />
    </span>
  )
}

export default BrandMark
