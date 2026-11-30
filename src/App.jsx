import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownUp, ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock3, Copy,
  Globe2, History as HistoryIcon, Info, Menu, RefreshCw, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import useCurrencyConverter from './hooks/useCurrencyConverter.js';
import useConversionHistory from './hooks/useConversionHistory.js';
import { currencies, getCurrency } from './data/currencies.js';

const navItems = [
  { to: '/', label: 'Converter', icon: ArrowDownUp, end: true },
  { to: '/history', label: 'History', icon: HistoryIcon },
  { to: '/about', label: 'About', icon: Info },
];

const money = (value, currency) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency,
  maximumFractionDigits: currency === 'JPY' || currency === 'KRW' ? 0 : 2,
}).format(value);

const dateLabel = (date) => {
  const parsed = new Date(date);
  if (!Number.isFinite(parsed.getTime())) return 'Unavailable';
  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
};

function Header({ menuOpen, setMenuOpen }) {
  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="Syed Exchange home">
        <span className="brand-mark">S</span>
        <span className="brand-word">Syed Exchange<span>.</span></span>
      </Link>
      <nav className={`nav-links${menuOpen ? ' nav-open' : ''}`} aria-label="Main navigation">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)}>
            <Icon size={15} strokeWidth={1.7} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="topbar-right">
        <span className="live-indicator"><i /> Live rates</span>
        <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} Syed Exchange</span>
      <span>Thoughtful currency, wherever life takes you.</span>
      <span className="footer-credit"><i /> Live reference rates</span>
    </footer>
  );
}

function CurrencySelect({ value, onChange, label }) {
  const currency = getCurrency(value);
  return (
    <label className="currency-select-wrap">
      <span className="sr-only">{label}</span>
      <span className="currency-selected-flag">{currency?.flag}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
        {currencies.map((option) => (
          <option value={option.code} key={option.code}>{option.code} — {option.name}</option>
        ))}
      </select>
      <span className="select-chevron">⌄</span>
    </label>
  );
}

function ConverterPage({ converter, addConversion, history }) {
  const {
    amount, setAmount, from, setFrom, to, setTo, rate, rateDate, loading,
    error, convertedAmount, swapCurrencies, refreshRate,
  } = converter;
  const amountRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [lastSavedKey, setLastSavedKey] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const canConvert = rate !== null && Number.isFinite(Number(amount)) && Number(amount) > 0;
  const fromCurrency = getCurrency(from);
  const toCurrency = getCurrency(to);
  const saveKey = canConvert
    ? `${Number(amount)}:${from}:${to}:${convertedAmount}:${rate}`
    : '';
  const alreadySaved = saveKey !== '' && (
    saveKey === lastSavedKey
    || history.some((item) => (
      `${Number(item.amount)}:${item.from}:${item.to}:${item.result}:${item.rate}` === saveKey
    ))
  );

  useEffect(() => {
    if (!saveMessage) return undefined;
    const timer = window.setTimeout(() => setSaveMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [saveMessage]);

  const handleConvert = useCallback(() => {
    if (!canConvert || convertedAmount === null) {
      amountRef.current?.focus();
      return;
    }
    const key = `${Number(amount)}:${from}:${to}:${convertedAmount}:${rate}`;
    const isAlreadyInHistory = history.some((item) => (
      `${Number(item.amount)}:${item.from}:${item.to}:${item.result}:${item.rate}` === key
    ));
    if (key === lastSavedKey || isAlreadyInHistory) {
      setSaveMessage('already');
      return;
    }
    addConversion({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount: Number(amount),
      from,
      to,
      result: convertedAmount,
      rate,
      date: new Date().toISOString(),
    });
    setLastSavedKey(key);
    setSaveMessage('saved');
  }, [addConversion, amount, canConvert, convertedAmount, from, history, lastSavedKey, rate, to]);

  const handleCopy = useCallback(async () => {
    if (convertedAmount === null) return;
    try {
      await navigator.clipboard.writeText(money(convertedAmount, to));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }, [convertedAmount, to]);

  return (
    <main className="page-shell">
      <div className="hero-grid">
        <section className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> THE WORLD, IN YOUR CURRENCY</div>
          <h1>Money moves.<br /><em>So should you.</em></h1>
          <p>Considered exchange rates for wherever life takes you. Convert with clarity, move with confidence.</p>
          <div className="trust-line"><ShieldCheck size={16} strokeWidth={1.6} /> Mid-market rates. No hidden markups.</div>
        </section>

        <section className="converter-card" aria-label="Currency converter">
          <div className="card-heading">
            <div>
              <span className="section-kicker">CURRENCY CONVERTER</span>
              <h2>A better exchange.</h2>
            </div>
            <button className={`icon-button refresh-button${loading ? ' is-loading' : ''}`} onClick={refreshRate} aria-label="Refresh exchange rate" title="Refresh rate">
              <RefreshCw size={17} />
            </button>
          </div>

          <div className="currency-fields">
            <div className="currency-field">
              <div className="field-topline"><label htmlFor="amount">You send</label><span>AMOUNT</span></div>
              <div className="field-controls">
                <input
                  ref={amountRef}
                  id="amount"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  aria-label={`Amount in ${from}`}
                />
                <CurrencySelect value={from} onChange={setFrom} label="Currency you send" />
              </div>
              <div className="currency-name">{fromCurrency?.name}</div>
            </div>

            <div className="swap-row">
              <span />
              <button className="swap-button" onClick={swapCurrencies} aria-label="Swap currencies" title="Swap currencies">
                <ArrowDownUp size={17} />
              </button>
              <span />
            </div>

            <div className="currency-field receive-field">
              <div className="field-topline"><label>You receive</label><span>CONVERTED AMOUNT</span></div>
              <div className="field-controls">
                <output className={`result-value${loading && !rate ? ' result-loading' : ''}`}>
                  {convertedAmount !== null ? new Intl.NumberFormat('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }).format(convertedAmount) : '—'}
                </output>
                <CurrencySelect value={to} onChange={setTo} label="Currency you receive" />
              </div>
              <div className="currency-name">{toCurrency?.name}</div>
            </div>
          </div>

          <div className="rate-line" aria-live="polite">
            {error ? <span className="error-message">{error}</span> : (
              <>
                <span className={`rate-dot${loading ? ' rate-pending' : ''}`} />
                <span>{rate !== null ? <>1 {from} = <strong>{new Intl.NumberFormat('en-US', { maximumSignificantDigits: 7 }).format(rate)} {to}</strong></> : loading ? 'Finding your latest rate…' : 'Rate unavailable'}</span>
                {rateDate && <span className="rate-date">Rate date: {dateLabel(rateDate)}</span>}
              </>
            )}
          </div>

          <button className={`convert-button${alreadySaved ? ' is-saved' : ''}`} onClick={handleConvert} disabled={!canConvert}>
            {alreadySaved ? <><Check size={17} /> Already saved</> : <>Save this conversion <ArrowRight size={17} /></>}
          </button>

          <div className="card-bottom">
            <span><Globe2 size={14} /> 23 currencies</span>
            <button className="copy-button" onClick={handleCopy} disabled={convertedAmount === null}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy result'}
            </button>
          </div>
        </section>
      </div>

      {saveMessage && (
        <div className="save-toast" role="status" aria-live="polite">
          <span className="toast-check"><Check size={15} /></span>
          <div>
            <strong>{saveMessage === 'saved' ? 'Conversion saved' : 'Already saved'}</strong>
            <span>{saveMessage === 'saved' ? 'Added to your conversion history.' : 'This exact conversion is already in history.'}</span>
          </div>
        </div>
      )}

      <section className="market-strip">
        <div className="market-heading"><span className="section-kicker">A LITTLE PERSPECTIVE</span><span>Popular exchanges</span></div>
        {[
          { from: 'USD', to: 'EUR', rate: '0.92', change: '+0.14%' },
          { from: 'GBP', to: 'USD', rate: '1.27', change: '+0.08%' },
          { from: 'EUR', to: 'GBP', rate: '0.84', change: '−0.03%' },
          { from: 'USD', to: 'JPY', rate: '149.82', change: '+0.22%' },
        ].map((pair) => (
          <div className="market-item" key={`${pair.from}-${pair.to}`}>
            <span className="market-pair">{getCurrency(pair.from)?.flag} {pair.from}<span className="pair-slash">/</span>{pair.to}</span>
            <span className="market-rate">{pair.rate}</span>
            <span className={`market-change${pair.change.startsWith('−') ? ' negative' : ''}`}>{pair.change}</span>
          </div>
        ))}
        <span className="market-note">Illustrative · indicative only</span>
      </section>

      <section className="feature-row">
        <div className="feature"><span className="feature-icon"><ShieldCheck size={18} /></span><div><h3>Fair by design</h3><p>Mid-market rates, always. The same rate banks use between themselves.</p></div></div>
        <div className="feature"><span className="feature-icon"><Clock3 size={18} /></span><div><h3>In the moment</h3><p>Fresh reference rates sourced daily from trusted financial institutions.</p></div></div>
        <div className="feature"><span className="feature-icon"><Sparkles size={18} /></span><div><h3>Nothing to hide</h3><p>No surprise fees or mysterious markups. Just the number that matters.</p></div></div>
      </section>
    </main>
  );
}

function HistoryPage({ history, deleteConversions, clearHistory, converter }) {
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState([]);
  const selectedCount = selectedIds.length;

  const toggleSelected = (id) => {
    setSelectedIds((ids) => (
      ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]
    ));
  };

  const handleDeleteSelected = () => {
    deleteConversions(selectedIds);
    setSelectedIds([]);
  };

  const handleOpenConversion = (item) => {
    converter.setAmount(String(item.amount));
    converter.setFrom(item.from);
    converter.setTo(item.to);
    navigate('/');
  };

  return (
    <main className="inner-page">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR ACTIVITY</div>
          <h1 className="inner-title">A record of <em>where you’ve been.</em></h1>
          <p className="inner-description">Your recent currency conversions, kept close at hand.</p>
        </div>
        {history.length > 0 && (
          <div className="history-actions">
            <button className="text-button delete-selected-button" onClick={handleDeleteSelected} disabled={selectedCount === 0}>
              Delete selected{selectedCount > 0 ? ` (${selectedCount})` : ''} <X size={15} />
            </button>
            <button className="text-button" onClick={clearHistory}>Clear history <X size={15} /></button>
          </div>
        )}
      </div>
      {history.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon"><HistoryIcon size={23} /></span>
          <h2>Nothing exchanged. Yet.</h2>
          <p>Your saved conversions will find a home here.</p>
          <button className="dark-button" onClick={() => navigate('/')}>Make a conversion <ArrowRight size={16} /></button>
        </div>
      ) : (
        <div className="history-table-wrap">
          <div className="history-table-head"><span>CONVERSION</span><span>EXCHANGE RATE</span><span>DATE</span><span /></div>
          {history.map((item) => (
            <div className="history-row" key={item.id}>
              <div className="history-conversion">
                <input
                  className="history-checkbox"
                  type="checkbox"
                  checked={selectedIds.includes(item.id)}
                  onChange={() => toggleSelected(item.id)}
                  aria-label={`Select ${money(item.amount, item.from)} to ${money(item.result, item.to)}`}
                />
                <span className="history-amount">{money(item.amount, item.from)}</span>
                <ArrowRight size={15} />
                <span className="history-result">{money(item.result, item.to)}</span>
              </div>
              <span className="history-rate">1 {item.from} = {new Intl.NumberFormat('en-US', { maximumSignificantDigits: 7 }).format(item.rate)} {item.to}</span>
              <span className="history-date">{dateLabel(item.date)}</span>
              <button
                className="history-arrow"
                type="button"
                onClick={() => handleOpenConversion(item)}
                aria-label={`Open conversion: ${money(item.amount, item.from)} to ${money(item.result, item.to)}`}
                title="Open this conversion"
              >
                <ArrowUpRight size={16} />
              </button>
            </div>
          ))}
          <p className="history-footnote">Stored privately in this browser · up to 50 recent conversions</p>
        </div>
      )}
    </main>
  );
}

function AboutPage() {
  return (
    <main className="inner-page about-page">
      <div className="eyebrow"><span className="eyebrow-line" /> A DIFFERENT KIND OF EXCHANGE</div>
      <h1 className="inner-title">Currency, <em>considered.</em></h1>
      <p className="about-lead">The world is already connected. Your money should be, too.</p>
      <div className="about-body">
        <div className="about-story">
          <h2>Clarity travels well.</h2>
          <p>Syed Exchange is a simple, thoughtful way to understand what your money is worth around the world. Whether you’re planning a trip, sending money to someone you love, or simply keeping an eye on the markets, we believe a good exchange starts with a clear number.</p>
          <p>We use live reference exchange rates. Rates are updated regularly and are provided for informational purposes; your bank or payment provider may offer a different rate.</p>
        </div>
        <aside className="about-note">
          <span className="feature-icon"><Globe2 size={19} /></span>
          <span className="section-kicker">OUR PROMISE</span>
          <h3>No noise.<br />Just perspective.</h3>
          <p>Clear rates, a considered experience, and your conversion history kept right here on your device.</p>
        </aside>
      </div>
      <Link to="/" className="back-link"><ArrowLeft size={15} /> Back to the converter</Link>
    </main>
  );
}

export default function App() {
  const { history, addConversion, deleteConversions, clearHistory } = useConversionHistory();
  const converter = useCurrencyConverter();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="app-frame">
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <Routes>
        <Route path="/" element={<ConverterPage converter={converter} addConversion={addConversion} history={history} />} />
        <Route path="/history" element={<HistoryPage history={history} deleteConversions={deleteConversions} clearHistory={clearHistory} converter={converter} />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<main className="not-found"><span className="eyebrow">404 · NOT FOUND</span><h1>That page wandered off.</h1><Link to="/">Return to Syed Exchange <ArrowRight size={16} /></Link></main>} />
      </Routes>
      <Footer />
      {location.pathname !== '/' && <span className="route-sr-only" aria-live="polite">{location.pathname === '/history' ? 'Conversion history' : 'About Syed Exchange'}</span>}
    </div>
  );
}
