import styles from './Coins.module.scss';

// The radius of each day's coin, as in the calendar on Home. 0: nothing spent.
const weeks = [
  [0, 9, 13.6, 6.6, 0, 20.6, 15.5],
  [7.4, 11, 6, 13.1, 17.7, 0, 14],
  [8.2, 25, 6.1, 12.2, 10, 19.7, 16.4],
  [7.1, 14.5, 21.4, 18.3, 0, 9.3, 16.8],
  [13.9, 16.6, 12.6],
];
const CELL = 50;

const coins = weeks.flatMap((week, row) =>
  week.map((radius, column) => ({
    radius,
    x: (column + 0.5) * CELL,
    y: (row + 0.5) * CELL,
  })),
);
const today = coins.at(-1);

/** Decoration: a month of days, where a bigger coin is a bigger day. */
export function Coins() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${7 * CELL} ${weeks.length * CELL}`}
      className={styles.coins}
    >
      {coins.map((coin) => (
        <circle
          key={`${coin.x} ${coin.y}`}
          cx={coin.x}
          cy={coin.y}
          r={coin.radius}
          className={coin === today ? styles.today : undefined}
        />
      ))}
    </svg>
  );
}
