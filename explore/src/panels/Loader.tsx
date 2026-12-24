export function Astronaut({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.3} viewBox="0 0 100 130" aria-hidden="true">
      <rect x="22" y="48" width="56" height="44" rx="10" fill="#33506a" />
      <path d="M33 88h14v34a5 5 0 0 1-5 5h-8a6 6 0 0 1-6-6zM53 88h14l5 33a6 6 0 0 1-6 6h-8a5 5 0 0 1-5-5z" fill="#d5e0e8" />
      <rect x="29" y="50" width="42" height="44" rx="12" fill="#eef4f8" />
      <path d="M31 56 18 84a6 6 0 0 0 11 5l8-16zM69 56l13 28a6 6 0 0 1-11 5l-8-16z" fill="#d5e0e8" />
      <circle cx="50" cy="30" r="25" fill="#eef4f8" />
      <rect x="31" y="17" width="38" height="27" rx="13" fill="#0c1a28" />
      <path d="M38 24c4-4 9-4 14-4" stroke="#4c9dc9" strokeWidth="3.500" strokeLinecap="round" fill="none" />
      <rect x="40" y="66" width="20" height="12" rx="3" fill="#4c9dc9" />
    </svg>
  );
}
export const Loader = () => <div className="loader" role="status"><Astronaut /><p>Loading</p></div>;
