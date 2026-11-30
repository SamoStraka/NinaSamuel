import { getAdventCandleCount } from '@/lib/advent'

export default function AdventWreath({ today }: { today: Date }) {
  const litCandles = getAdventCandleCount(today)

  return (
    <svg className="hero-illustration" viewBox="0 0 170 190" fill="none" role="img"
      aria-label={`Adventný veniec: zapálené sviečky ${litCandles} zo 4`}>
      <circle cx="87" cy="93" r="72" fill="#F6E8C9" fillOpacity=".08" />
      <circle cx="87" cy="93" r="57" stroke="#E7D5AE" strokeOpacity=".2" />
      <ellipse cx="85" cy="147" rx="66" ry="12" fill="#172F25" fillOpacity=".3" />
      <ellipse cx="85" cy="129" rx="56" ry="23" stroke="#254A37" strokeWidth="22" />
      <ellipse cx="85" cy="125" rx="56" ry="23" stroke="#638565" strokeWidth="16" />
      {Array.from({ length: 20 }, (_, index) => {
        const angle = index * Math.PI / 10
        const x = 85 + Math.cos(angle) * 57
        const y = 125 + Math.sin(angle) * 23
        return (
          <g key={index} transform={`translate(${x} ${y}) rotate(${index * 18})`}>
            <path d="M-9-5 0 0-9 5M-4-7 5 0-4 7" stroke={index % 2 ? '#92AB8A' : '#B3C4A5'} strokeWidth="2" strokeLinecap="round" />
          </g>
        )
      })}
      {[
        { x: 48, y: 65 },
        { x: 104, y: 65 },
        { x: 28, y: 87 },
        { x: 124, y: 87 },
      ].map(({ x, y }, index) => (
        <g key={index} data-candle={index + 1} data-lit={index < litCandles}>
          {index < litCandles && (
            <g>
              <circle cx={x + 8} cy={y - 10} r="17" fill="#EDCF91" fillOpacity=".12" />
              <path d={`M${x + 8} ${y - 24}c-2 7-7 10-7 16a7 7 0 0 0 14 0c0-6-5-9-7-16Z`} fill="#EDCF91" />
              <path d={`M${x + 8} ${y - 14}c-1 4-3 5-3 8a3 3 0 0 0 6 0c0-3-2-4-3-8Z`} fill="#FFF5DB" />
            </g>
          )}
          <rect x={x} y={y} width="16" height="43" rx="3" fill={index === 2 ? '#C58D9C' : '#8C719D'} />
          <path d={`M${x + 4} ${y + 6}v31`} stroke={index === 2 ? '#EDBFCA' : '#C1A9CE'} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx={x + 8} cy={y + 2} rx="8" ry="3" fill={index === 2 ? '#EDBFCA' : '#C1A9CE'} />
          <path d={`M${x + 8} ${y + 1}v-5`} stroke="#493D2B" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      ))}
      <path d="M35 139c27 15 73 15 100 0" stroke="#92AB8A" strokeWidth="7" strokeLinecap="round" />
      {[42, 69, 108, 132].map((x, index) => (
        <g key={x} fill="#BA5B54">
          <circle cx={x} cy={index % 2 ? 146 : 137} r="3" />
          <circle cx={x + 5} cy={index % 2 ? 149 : 140} r="2.5" />
        </g>
      ))}
      <path d="M85 148c-24-20-26 7 0 0 24-20 26 7 0 0Z" fill="#AF554F" stroke="#E3A79A" strokeWidth="1.5" />
      <path d="m83 150-6 15 9-5 7 5-5-15" fill="#AF554F" />
      <circle cx="85" cy="148" r="4" fill="#D6B887" />
      <path d="M27 58v10m-5-5h10M139 46v12m-6-6h12" stroke="#E8D3A4" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}
