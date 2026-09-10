const benefits = [
  {
    title: "Fast responses",
    text: "Get transport pricing without spending your day chasing callbacks.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.8 16.9v2.4a1.7 1.7 0 0 1-1.85 1.7 16.6 16.6 0 0 1-7.24-2.57 16.3 16.3 0 0 1-5.02-5.02A16.6 16.6 0 0 1 4.12 6.1 1.7 1.7 0 0 1 5.81 4.4h2.4a1.7 1.7 0 0 1 1.7 1.46c.1.82.29 1.62.56 2.38a1.7 1.7 0 0 1-.38 1.79l-1.02 1.02a13.3 13.3 0 0 0 5.02 5.02l1.02-1.02a1.7 1.7 0 0 1 1.79-.38c.76.27 1.56.46 2.38.56a1.7 1.7 0 0 1 1.46 1.7Z" />
      </svg>
    ),
  },
  {
    title: "Clear pricing",
    text: "Review the transport cost before you approve the move.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v18M8.5 7.5h5.2a2.8 2.8 0 0 1 0 5.6H8.5l5.8 5.4" />
      </svg>
    ),
  },
  {
    title: "Canada-wide coordination",
    text: "Dealer trades, auction purchases and inventory transfers across Canada.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19.4 10.5c0 5.7-7.4 10.9-7.4 10.9S4.6 16.2 4.6 10.5a7.4 7.4 0 1 1 14.8 0Z" />
        <circle cx="12" cy="10.3" r="2.7" />
      </svg>
    ),
  },
  {
    title: "Everything in one place",
    text: "Follow quotes, active transports and paperwork in your customer portal.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 7.2h6.2l2 2.2H20.5v9.4a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8V7.2Z" />
      </svg>
    ),
  },
]

export function Benefits() {
  return (
    <div className="strip">
      <div className="wrap" id="bens">
        {benefits.map((b) => (
          <div className="bn" key={b.title}>
            <span className="ic">{b.icon}</span>
            <h3>{b.title}</h3>
            <p>{b.text}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
