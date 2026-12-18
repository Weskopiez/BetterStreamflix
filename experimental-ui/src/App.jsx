import { useEffect, useMemo, useState, useTransition } from 'react'
import heroPoster from './assets/hero.png'

const FALLBACK_RAILS = [
  {
    id: 'continue',
    title: 'Continue watching',
    items: [
      { id: '1', title: 'Night Harbor', subtitle: 'S2 · E4', progress: 68, poster: '' },
      { id: '2', title: 'Amber Circuit', subtitle: '72%', progress: 72, poster: '' },
      { id: '3', title: 'Glass Orchard', subtitle: 'S1 · E1', progress: 31, poster: '' },
      { id: '11', title: 'The Long Winter', subtitle: 'S1 · E7', progress: 46, poster: '' },
    ],
  },
  {
    id: 'live',
    title: 'Live TV',
    items: [
      { id: '4', title: 'ESPN', subtitle: 'Sports', poster: '' },
      { id: '5', title: 'Sky Sports', subtitle: 'Live', poster: '' },
      { id: '6', title: 'CNN', subtitle: 'News', poster: '' },
      { id: '7', title: 'DAZN', subtitle: 'Sports', poster: '' },
      { id: '12', title: 'Discovery', subtitle: 'Documentary', poster: '' },
    ],
  },
  {
    id: 'trending',
    title: 'Popular this week',
    items: [
      { id: '8', title: 'Velvet Signal', subtitle: 'Movie', poster: '' },
      { id: '9', title: 'Northline', subtitle: 'Series', poster: '' },
      { id: '10', title: 'Ivory Drift', subtitle: 'Movie', poster: '' },
      { id: '13', title: 'Solaris', subtitle: 'Limited series', poster: '' },
      { id: '14', title: 'Red Divide', subtitle: 'Movie', poster: '' },
    ],
  },
]

function Icon({ name, size = 20 }) {
  const paths = {
    home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10M9.5 20v-6h5v6" /></>,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    live: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3Z" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-2.6V20a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L7.6 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6.4 14h-.2v-2.6h.2A1.7 1.7 0 0 0 8 10.4a1.7 1.7 0 0 0-.3-1.9l-.1-.1L9.4 6.6l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 12.4 5v-.2H15V5a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2V14H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
    play: <path d="m8 5 11 7-11 7Z" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
  }
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function bridge() {
  return window.BetterStreamflixNative || null
}

function callNative(action, payload = {}) {
  const native = bridge()
  if (!native?.postMessage) return false
  try {
    native.postMessage(JSON.stringify({ action, ...payload }))
    return true
  } catch {
    return false
  }
}

function posterStyle(item) {
  if (item.poster) {
    return { backgroundImage: `url("${item.poster}")` }
  }
  const hue = Math.abs(hash(item.title || item.id)) % 360
  return {
    backgroundImage: `linear-gradient(160deg, hsl(${hue} 55% 42%), hsl(${(hue + 40) % 360} 40% 18%))`,
  }
}

function hash(value) {
  let h = 0
  for (let i = 0; i < value.length; i += 1) {
    h = (h << 5) - h + value.charCodeAt(i)
    h |= 0
  }
  return h
}

export default function App() {
  const [rails, setRails] = useState(FALLBACK_RAILS)
  const [profile, setProfile] = useState({ name: 'You', accent: '#E85A2A' })
  const [tab, setTab] = useState('home')
  const [status, setStatus] = useState('')
  const [heroIndex, setHeroIndex] = useState(0)
  const [, startTransition] = useTransition()

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', profile.accent || '#E85A2A')
  }, [profile.accent])

  useEffect(() => {
    window.__luminaReceive = (raw) => {
      try {
        const data = typeof raw === 'string' ? JSON.parse(raw) : raw
        startTransition(() => {
          if (data.profile) setProfile((prev) => ({ ...prev, ...data.profile }))
          if (Array.isArray(data.rails) && data.rails.length) setRails(data.rails)
          if (typeof data.status === 'string') setStatus(data.status)
        })
      } catch (error) {
        console.warn('Lumina payload ignored', error)
      }
    }
    callNative('ready')
    return () => {
      delete window.__luminaReceive
    }
  }, [])

  const heroCandidates = useMemo(() => {
    const items = rails.flatMap((rail) => rail.items)
    const unique = items.filter((item, index, all) =>
      all.findIndex((candidate) => candidate.id === item.id) === index
    )
    const candidates = unique.slice(0, 5).map((item) => ({
      ...item,
      poster: item.poster || heroPoster,
    }))
    return candidates.length
      ? candidates
      : [{ id: 'hero', title: 'Lumina', subtitle: 'Experimental shell', poster: heroPoster }]
  }, [rails])

  useEffect(() => {
    setHeroIndex(0)
  }, [heroCandidates])

  useEffect(() => {
    if (heroCandidates.length < 2) return undefined
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroCandidates.length)
    }, 10000)
    return () => window.clearInterval(timer)
  }, [heroCandidates])

  const hero = heroCandidates[heroIndex % heroCandidates.length]

  const showHero = (direction) => {
    setHeroIndex((current) =>
      (current + direction + heroCandidates.length) % heroCandidates.length
    )
  }

  const openItem = (item) => {
    if (!callNative('open', { id: item.id, title: item.title })) {
      setStatus(`Open ${item.title}`)
    }
  }

  const openNative = (dest) => {
    setTab(dest)
    if (!callNative('navigate', { dest })) {
      setStatus(`Navigate ${dest}`)
    }
  }

  return (
    <div className="shell">
      <nav className="left-rail" aria-label="Primary">
        <button className="left-rail-brand" type="button" onClick={() => openNative('home')} aria-label="BetterStreamflix home">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
        <div className="left-rail-links">
          {[
            ['home', 'home', 'Home'],
            ['search', 'search', 'Search'],
            ['live', 'live', 'Live'],
            ['settings', 'settings', 'Settings'],
          ].map(([id, icon, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'active' : undefined}
              onClick={() => openNative(id)}
              aria-label={label}
              title={label}
            >
              <Icon name={icon} size={21} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button className="left-rail-profile" type="button" onClick={() => openNative('settings')} aria-label="Open profile">
          {profile.name.slice(0, 1).toUpperCase()}
        </button>
      </nav>

      <header className="topbar">
        <button className="brand" type="button" onClick={() => openNative('home')} aria-label="BetterStreamflix home">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="brand-name">Better<span>Streamflix</span></span>
        </button>
        <div className="topbar-actions">
          <button className="icon-button" type="button" onClick={() => openNative('search')} aria-label="Search">
            <Icon name="search" />
          </button>
          <button className="profile-button" type="button" onClick={() => openNative('settings')} aria-label="Open profile">
            <span>{profile.name.slice(0, 1).toUpperCase()}</span>
          </button>
        </div>
      </header>

      <section
        className="hero"
        style={{ '--hero-image': `url("${hero.poster}")` }}
        key={hero.id}
      >
        <div className="hero-art" />
        <div className="hero-copy">
          <div className="eyebrow"><span /> Featured today</div>
          <h1>{hero.title}</h1>
          <p>
            {hero.subtitle ||
              'A cinematic React shell for catalogs, live TV, and profiles — wired to native playback.'}
          </p>
          <div className="cta-row">
            <button className="cta cta-primary" type="button" onClick={() => openItem(hero)}>
              <Icon name="play" size={18} />
              <span>Play now</span>
            </button>
            <button className="cta cta-ghost" type="button" onClick={() => openItem(hero)}>
              <Icon name="plus" size={18} />
              <span>My list</span>
            </button>
          </div>
        </div>
        <div className="hero-controls">
          <div className="hero-dots" aria-label="Featured titles">
            {heroCandidates.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={index === heroIndex ? 'active' : undefined}
                onClick={() => setHeroIndex(index)}
                aria-label={`Show ${item.title}`}
                aria-current={index === heroIndex ? 'true' : undefined}
              />
            ))}
          </div>
          <button className="hero-next" type="button" onClick={() => showHero(1)} aria-label="Next featured title">
            <Icon name="arrow" />
          </button>
        </div>
      </section>

      {status ? <div className="status">{status}</div> : null}

      {rails.map((rail) => (
        <section className="rail" key={rail.id}>
          <div className="rail-head">
            <h2>{rail.title}</h2>
            <span>{rail.items.length} titles</span>
          </div>
          <div className="rail-scroll">
            {rail.items.map((item) => (
              <button
                key={`${rail.id}-${item.id}`}
                className="poster"
                type="button"
                onClick={() => openItem(item)}
              >
                <div className="poster-art" style={posterStyle(item)}>
                  {item.poster ? <img src={item.poster} alt="" loading="lazy" /> : null}
                  {typeof item.progress === 'number' ? (
                    <div className="progress-track" aria-label={`${item.progress}% watched`}>
                      <span style={{ width: `${item.progress}%` }} />
                    </div>
                  ) : null}
                </div>
                <strong>{item.title}</strong>
                {item.subtitle ? <em>{item.subtitle}</em> : null}
              </button>
            ))}
          </div>
        </section>
      ))}

      <nav className="dock" aria-label="Primary">
        {[
          ['home', 'home', 'Home'],
          ['search', 'search', 'Search'],
          ['live', 'live', 'Live'],
          ['settings', 'settings', 'Settings'],
        ].map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'active' : undefined}
            onClick={() => openNative(id)}
          >
            <span className="dock-icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}
