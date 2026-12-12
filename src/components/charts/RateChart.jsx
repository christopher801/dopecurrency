import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

function ChartTooltip({ active, payload, label, locale, formatDate, formatRate }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      <strong>{formatDate(label, locale)}</strong>
      {payload.filter((item) => Number.isFinite(item.value)).map((item) => (
        <span key={item.dataKey} style={{ color: item.color }}>
          <i className="tooltip-dot" />{item.name}: {formatRate(item.value, locale)}
        </span>
      ))}
    </div>
  )
}

export default function RateChart({ data, previous, locale, formatDate, formatRate, compare, chartLabel, currentLabel, previousLabel }) {
  const merged = compare
    ? [
      ...data.map((item) => ({ ...item, period: 'current' })),
      ...previous.map((item) => ({ ...item, previousRate: item.rate, rate: undefined, period: 'previous' })),
    ].sort((a, b) => a.date.localeCompare(b.date))
    : data
  return (
    <div className="chart-container" role="img" aria-label={chartLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={merged} margin={{ top: 12, right: 12, bottom: 4, left: 0 }}>
          <XAxis dataKey="date" tickFormatter={(value) => formatDate(value, locale, { month: 'short', day: 'numeric' })} minTickGap={34} tickLine={false} axisLine={false} />
          <YAxis orientation="right" width={62} tickFormatter={(value) => formatRate(value, locale)} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
          <Tooltip content={<ChartTooltip locale={locale} formatDate={formatDate} formatRate={formatRate} />} />
          <Line type="monotone" dataKey="rate" name={currentLabel} stroke="#2563eb" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} connectNulls={false} />
          {compare && <Line type="monotone" dataKey="previousRate" name={previousLabel} stroke="#06b6d4" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} connectNulls={false} />}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

