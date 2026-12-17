export function Branch() {
  return (
    <svg
      viewBox="0 0 140 110"
      aria-hidden="true"
      className="sprig"
      fill="currentColor"
    >
      <path
        d="M6 108Q70 98 122 9M48 91Q65 70 66 43M75 72Q101 67 124 51"
        stroke="currentColor"
        strokeWidth="1.3"
        fill="none"
      />
      {[
        [23, 103, -49],
        [39, 96, 58],
        [61, 71, -41],
        [65, 56, 12],
        [80, 66, -14],
        [92, 63, 85],
        [108, 57, 48],
        [101, 40, -10],
        [108, 30, 66],
        [116, 19, 31],
      ].map(([x, y, r], i) => (
        <path
          key={i}
          opacity={i % 2 ? 0.6 : 0.9}
          transform={"translate(" + x + " " + y + ") rotate(" + r + ")"}
          d="M0 0Q-12-14 0-32Q11-13 0 0"
        />
      ))}
    </svg>
  );
}
export function Stationery({ initials }: { initials: string }) {
  return (
    <span className="stationery" aria-hidden="true">
      <span className="insert">{initials}</span>
      <span className="folds" />
      <span className="flap" />
      <span className="wax">{initials}</span>
    </span>
  );
}
