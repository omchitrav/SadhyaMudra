import { useMemo, useState } from "react";
import {
  formatCompactMoney,
  formatMoney,
} from "../../../shared/utils/format";
import type { AccountTransaction } from "../../transactions/types/transaction";

type TransactionVolumeChartProps = {
  transactions: AccountTransaction[];
  currency: string;
  periodDays: number;
};

type Bucket = {
  date: Date;
  label: string;
  deposits: number;
  withdrawals: number;
};

export default function TransactionVolumeChart({
  transactions,
  currency,
  periodDays,
}: TransactionVolumeChartProps) {
  const [series, setSeries] = useState({ deposits: true, withdrawals: true });
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const buckets = useMemo<Bucket[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const bucketCount = 7;
    const list: Bucket[] = Array.from({ length: bucketCount }, (_, index) => {
      const daysAgo = Math.ceil((periodDays * (bucketCount - 1 - index)) / bucketCount);
      const date = new Date(today);
      date.setDate(today.getDate() - daysAgo);
      return {
        date,
        label: date.toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
        }),
        deposits: 0,
        withdrawals: 0,
      };
    });

    for (const txn of transactions) {
      const created = new Date(txn.createdAt);
      const diffMs = Date.now() - created.getTime();
      const diffDays = Math.max(0, Math.floor(diffMs / 86_400_000));
      if (diffDays > periodDays) continue;

      const idx = Math.min(
        bucketCount - 1,
        Math.max(
          0,
          bucketCount - 1 - Math.floor((diffDays * bucketCount) / (periodDays + 1)),
        ),
      );
      const isDeposit = txn.type.toUpperCase().includes("DEPOSIT");
      if (isDeposit) {
        list[idx].deposits += Math.abs(txn.amount);
      } else {
        list[idx].withdrawals += Math.abs(txn.amount);
      }
    }

    return list;
  }, [periodDays, transactions]);

  const maxValue = useMemo(() => {
    const raw = Math.max(
      1,
      ...buckets.flatMap((b) => [
        series.deposits ? b.deposits : 0,
        series.withdrawals ? b.withdrawals : 0,
      ]),
    );
    const step = raw <= 1000 ? 250 : raw <= 10000 ? 2500 : Math.ceil(raw / 4 / 1000) * 1000;
    return Math.ceil(raw / step) * step;
  }, [buckets, series.deposits, series.withdrawals]);

  const coords = (key: "deposits" | "withdrawals") =>
    buckets.map((bucket, index) => [
      (index / (buckets.length - 1)) * 600,
      171 - (bucket[key] / maxValue) * 160,
    ]);

  const buildCurve = (points: number[][]) =>
    points.reduce(
      (path, [x, y], index) =>
        index === 0
          ? `M${x},${y}`
          : `${path} C${x - 52},${points[index - 1][1]} ${x - 48},${y} ${x},${y}`,
      "",
    );

  const money = (value: number) => formatMoney(value, currency);

  const depositCurve = buildCurve(coords("deposits"));
  const withdrawalCurve = buildCurve(coords("withdrawals"));

  return (
    <section className="panel volume-chart-card">
      <div className="volume-chart-head">
        <div>
          <h2 className="display-heading">Transaction volume</h2>
          <p className="staff-section-subtitle">
            Deposits and withdrawals over the last {periodDays} days
          </p>
        </div>

        <div className="volume-legend">
          <button
            type="button"
            aria-pressed={series.deposits}
            className={series.deposits ? "legend-btn" : "legend-btn muted"}
            onClick={() => {
              setSeries((prev) => ({ ...prev, deposits: !prev.deposits }));
              setActiveIndex(null);
            }}
          >
            <span className="legend-dot deposit" />
            Deposits
          </button>

          <button
            type="button"
            aria-pressed={series.withdrawals}
            className={series.withdrawals ? "legend-btn" : "legend-btn muted"}
            onClick={() => {
              setSeries((prev) => ({ ...prev, withdrawals: !prev.withdrawals }));
              setActiveIndex(null);
            }}
          >
            <span className="legend-dot withdrawal" />
            Withdrawals
          </button>
        </div>
      </div>

      <div className="volume-chart-body">
        <div className="volume-y-axis tabular">
          {[1, 0.75, 0.5, 0.25, 0].map((ratio) => (
            <span key={ratio}>
              {formatCompactMoney(maxValue * ratio, currency)}
            </span>
          ))}
        </div>

        <div
          className="volume-plot"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <svg
            className="volume-svg"
            viewBox="0 0 600 180"
            preserveAspectRatio="none"
            role="img"
            aria-label="Deposits and withdrawals trend chart"
          >
            <defs>
              <linearGradient id="sm-volume-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4169fa" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#4169fa" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[11, 51, 91, 131, 171].map((y) => (
              <line
                key={y}
                x1="0"
                x2="600"
                y1={y}
                y2={y}
                stroke="#e4eaf4"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />
            ))}

            {series.deposits && (
              <>
                <path
                  d={`${depositCurve} L600,171 L0,171 Z`}
                  fill="url(#sm-volume-area)"
                />
                <path
                  d={depositCurve}
                  fill="none"
                  stroke="#2d56e9"
                  strokeWidth="2.6"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}

            {series.withdrawals && (
              <path
                d={withdrawalCurve}
                fill="none"
                stroke="#168b82"
                strokeWidth="2.2"
                strokeDasharray="5 4"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {activeIndex !== null && (
              <line
                x1={(activeIndex / (buckets.length - 1)) * 600}
                x2={(activeIndex / (buckets.length - 1)) * 600}
                y1="11"
                y2="171"
                stroke="#526287"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          <div className="volume-hit-grid">
            {buckets.map((bucket, index) => (
              <button
                key={bucket.label}
                type="button"
                aria-label={`${bucket.label}: ${money(bucket.deposits)} deposits, ${money(bucket.withdrawals)} withdrawals`}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
              />
            ))}
          </div>

          {activeIndex !== null && (
            <div
              className="volume-tooltip tabular"
              style={{ left: `${Math.min(68, (activeIndex / 6) * 100)}%` }}
            >
              <strong>{buckets[activeIndex].label}</strong>
              {series.deposits && (
                <span>In: {money(buckets[activeIndex].deposits)}</span>
              )}
              {series.withdrawals && (
                <span>Out: {money(buckets[activeIndex].withdrawals)}</span>
              )}
            </div>
          )}

          <div className="volume-x-axis">
            {buckets.map((bucket, index) => (
              <span
                key={bucket.label}
                className={index % 2 === 1 ? "hide-mobile" : ""}
              >
                {bucket.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
