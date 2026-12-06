import './PrintShowcase.css'

function PrintShowcase() {
  return (
    <svg className="print-showcase" viewBox="0 0 390 315" role="img" aria-label="Documents et supports imprimés">
      <defs>
        <linearGradient id="print-cover" x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#08a5bf" />
          <stop offset="1" stopColor="#075b70" />
        </linearGradient>
        <filter id="print-shadow" x="-30%" y="-30%" width="170%" height="180%">
          <feDropShadow dx="3" dy="16" stdDeviation="11" floodColor="#003744" floodOpacity=".28" />
        </filter>
      </defs>
      <g filter="url(#print-shadow)">
        <g transform="rotate(-12 158 145)">
          <rect x="76" y="35" width="172" height="222" rx="10" fill="#f5f8f9" />
          <rect x="84" y="27" width="172" height="222" rx="10" fill="#fff" />
          <rect x="99" y="43" width="142" height="76" rx="6" fill="url(#print-cover)" />
          <path d="M111 103c17-30 38-31 57-3 14-21 30-19 57 4" fill="none" stroke="#ffda36" strokeWidth="4" />
          <text x="111" y="66" fill="#fff" fontSize="10" fontWeight="700" letterSpacing="1.3">ATHEER</text>
          <path d="M102 137h110M102 145h96M102 153h105M102 166h75" stroke="#b5c5c9" strokeWidth="3" strokeLinecap="round" />
          <rect x="101" y="183" width="53" height="42" rx="4" fill="#f4d94c" />
          <rect x="162" y="183" width="62" height="7" rx="3" fill="#ef4b91" />
          <path d="M162 198h59M162 207h51M162 216h43" stroke="#c6d1d3" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g transform="rotate(10 276 185)">
          <rect x="237" y="114" width="89" height="121" rx="7" fill="#f02e80" />
          <rect x="246" y="124" width="72" height="50" rx="3" fill="#ffda36" />
          <path d="M254 190h55M254 198h44M254 207h50M254 216h36" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}

export default PrintShowcase
