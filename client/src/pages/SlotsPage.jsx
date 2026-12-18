import { useEffect, useState } from 'react';
import { endpoints } from '../api/client.js';
import { useAsync, useDebounce } from '../hooks/useAsync.js';
import { useAuth } from '../context/AuthContext.jsx';
import SlotFilters from '../components/SlotFilters.jsx';
import SlotCard, { SlotSkeleton } from '../components/SlotCard.jsx';
import StateBox, { RetryButton } from '../components/StateBox.jsx';
import { kg } from '../utils/format.js';

const PREF_KEY = 'greenloop.slotFilters';
const BLANK = { q: '', zone: '', material: '', day: '', available: false };

function loadPrefs() {
  try { const p = JSON.parse(localStorage.getItem(PREF_KEY)); return { ...BLANK, zone: p?.zone || '', available: !!p?.available }; }
  catch { return BLANK; }   // storage blocked or corrupt: start clean
}

function Hero() {
  const stats = useAsync((s) => endpoints.publicStats(s), []);
  const st = stats.data?.stats;
  return (
    <section className="hero">
      <div className="hero-text">
        <h1>Schedule a recycling pickup in your neighbourhood</h1>
        <p>For households and small shops that sort their waste but have no easy way to drop it off. Find a collection slot in your zone, check that your materials are accepted, and book a pickup in under a minute.</p>
        <ol className="steps">
          <li>Filter the weekly slots for your zone.</li>
          <li>Choose materials and estimate the weight.</li>
          <li>Submit. The server checks capacity and conflicts for you, and a coordinator confirms.</li>
        </ol>
      </div>
      <aside className="board" aria-label="Open places this week">
        <h2>Open places this week</h2>
        {stats.loading && !st && <p className="muted">Loading…</p>}
        {stats.error && <p className="muted">Live numbers are unavailable right now.</p>}
        {st && (
          <>
            <ul>
              {st.zones.map((z) => (
                <li key={z.zone}>
                  <span>{z.zone}</span>
                  <progress value={z.booked} max={z.capacity} className={z.spaceLeft === 0 ? 'tone-red' : ''} aria-label={`${z.zone}: ${z.spaceLeft} places left`} />
                  <b>{z.spaceLeft}</b>
                </li>
              ))}
            </ul>
            <p className="board-foot">{st.pickupsCollected} pickups done so far · {kg(st.kgCollected)} recycled</p>
          </>
        )}
      </aside>
    </section>
  );
}

export default function SlotsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(loadPrefs);
  const q = useDebounce(filters.q.trim(), 300);
  const meta = useAsync((s) => endpoints.meta(s), []);
  const slots = useAsync((s) => endpoints.slots({ q, zone: filters.zone, material: filters.material, day: filters.day, available: filters.available }, s),
    [q, filters.zone, filters.material, filters.day, filters.available]);

  useEffect(() => {   // remember the two most useful filters between visits
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ zone: filters.zone, available: filters.available })); } catch { /* ignore */ }
  }, [filters.zone, filters.available]);

  const list = slots.data?.slots ?? [];
  const filtered = Boolean(q || filters.zone || filters.material || filters.day || filters.available);

  return (
    <>
      <Hero />
      <h2 className="section-title">Weekly pickup slots</h2>
      <SlotFilters filters={filters} onChange={setFilters} onReset={() => setFilters(BLANK)} meta={meta.data} />

      {slots.error && !slots.data ? (
        <StateBox kind="error" title="We could not load the slots" message={slots.error.message} action={<RetryButton onClick={slots.reload} />} />
      ) : slots.loading && !slots.data ? (
        <div className="grid-cards" aria-busy="true" aria-label="Loading slots">
          {[1, 2, 3, 4, 5, 6].map((i) => <SlotSkeleton key={i} />)}
        </div>
      ) : list.length === 0 ? (
        <StateBox kind="empty" title="No slots match these filters"
          message="Try another zone or day, or clear the filters to see every weekly slot."
          action={<button type="button" className="btn btn-outline" onClick={() => setFilters(BLANK)}>Reset filters</button>} />
      ) : (
        <>
          <p className="result-count" role="status" aria-live="polite">
            Showing {list.length} of {slots.data.total} slots{filtered ? ' (filtered)' : ''}.
          </p>
          {slots.error && <StateBox kind="error" title="Could not refresh" message={slots.error.message} action={<RetryButton onClick={slots.reload} />} />}
          <div className={`grid-cards ${slots.loading ? 'is-refreshing' : ''}`}>
            {list.map((s) => <SlotCard key={s.id} slot={s} materials={meta.data?.materials} user={user} />)}
          </div>
        </>
      )}
    </>
  );
}
