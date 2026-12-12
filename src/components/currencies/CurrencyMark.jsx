export default function CurrencyMark({ code, className = '' }) {
  return <span className={'currency-code-badge ' + className} aria-hidden="true">{code.slice(0, 1)}</span>
}
