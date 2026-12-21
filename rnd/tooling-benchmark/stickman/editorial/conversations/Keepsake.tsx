import React from 'react';

// The low chair stays between the figures and below their hands.
export function Keepsake({ sheets }: { sheets: boolean }) {
  return (
    <g transform="translate(490 1095)" stroke="#21191b" strokeWidth="6" strokeLinejoin="round">
      <ellipse cy="7" rx="82" ry="12" fill="#231923" opacity=".4" stroke="none" />
      <path d="M-55 0L-49 -194Q0 -219 49 -194L55 0M-50 -96H50"
        stroke="#302128" strokeWidth="15" fill="none" />
      <path d="M-55 0L-49 -194Q0 -219 49 -194L55 0M-50 -96H50"
        stroke="#956a48" strokeWidth="7" fill="none" />
      <path d="M-46 -177Q0 -189 46 -177V-153Q0 -165 -46 -153Z" fill="#845535" />
      <path d="M-50 -96H50L66 -77V-68H-66V-77Z" fill="#b3865a" />
      <path d="M-59 -71L-63 8M59 -71L63 8" stroke="#5d3f31" strokeWidth="11" />
      {sheets ? (
        <g strokeWidth="3">
          {[-95,-115,-135].map((y,i) => (
            <g key={y} transform={`translate(${i%2 ? 5 : -2} ${y})`}>
              <rect x="-52" width="104" height="20" rx="9" fill={i%2 ? '#537495' : '#719bbc'} />
              <path d="M-43 6H30M-26 1V18" stroke="#bfd1e2" />
            </g>
          ))}
        </g>
      ) : (
        <g strokeWidth="3">
          <path d="M-30 -191L-12 -156L6 -191" fill="none" stroke="#f5c280" />
          <circle cx="-12" cy="-146" r="14" fill="#a63339" />
          <circle cx="-16" cy="-150" r="4" stroke="none" fill="#ffe1b7" />
        </g>
      )}
    </g>
  );
}
