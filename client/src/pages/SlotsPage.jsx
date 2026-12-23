import { useEffect, useState } from 'react';
import { endpoints } from '../api/client.js';
import { useAsync, useDebounce } from '../hooks/useAsync.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Street } from '../components/Street.jsx';
import WeekStrip, { WEEK } from '../components/WeekStrip.jsx';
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

function ZoneBoard() {
  const stats = useAsync((s) => endpoints.publicStats(s), []);
  const st = stats.data?.stats;
  return (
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
                <progress value={z.spaceLeft} max={z.capacity} aria-label={`${z.zone}: ${z.spaceLeft} places left`} />
                <b>{z.spaceLeft}</b>
              </li>
            ))}
          </ul>
          <p className="board-foot">{kg(st.kgCollected)} recycled in {st.pickupsCollected} pickups so far</p>
        </>
      )}
    </aside>
  );
}

function HowItWorks() {
  return (
    <section className="how">
      <h2>How a pickup works</h2>
      <ol className="steps">
        <li><b>Choose a slot</b> Pick a day and a zone that takes your materials.</li>
        <li><b>Tell us what you have</b> Tick the materials and estimate the weight to see your credit.</li>
        <li><b>Hand it over</b> A coordinator confirms your place. Have everything ready on the day.</li>
      </ol>
    </section>
  );
}

export default function SlotsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(loadPrefs);
  const q = useDebounce(filters.q.trim(), 300);
  const meta = useAsync((s) => endpoints.meta(s), []);
  const slots = useAsync((s) => endpoints.slots({ q, zone: filters.zone, material: filters.material, available: filters.available }, s),
    [q, filters.zone, filters.material, filters.available]);

  useEffect(() => {   // remember the two most useful filters between visits
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ zone: filters.zone, available: filters.available })); } catch { /* ignore */ }
  }, [filters.zone, filters.available]);

  const week = slots.data?.slots;   // every day, so the week strip can count them; the day filter is applied here
  const list = (week ?? []).filter((s) => !filters.day || s.day === filters.day)
    .sort((a, b) => WEEK.indexOf(a.day) - WEEK.indexOf(b.day) || a.timeRange.localeCompare(b.timeRange));
  const days = [...new Set(list.map((s) => s.day))];
  const filtered = Boolean(q || filters.zone || filters.material || filters.day || filters.available);

  return (
    <>
      <section className="hero">
        <h1>You sort it.<br />We collect it.</h1>
        <p>Book a recycling pickup from your door. Choose a day, check that we take your materials, and see your credit before you book.</p>
        <Street />
      </section>
      <WeekStrip slots={week} value={filters.day} onChange={(day) => setFilters((f) => ({ ...f, day }))} />
      <h2 className="section-title">{filters.day ? `${filters.day} pickups` : 'Weekly pickup slots'}</h2>
      <SlotFilters filters={filters} onChange={setFilters} onReset={() => setFilters(BLANK)} meta={meta.data} />

      {slots.error && !slots.data ? (
        <StateBox kind="error" title="We could not load the slots" message={slots.error.message} action={<RetryButton onClick={slots.reload} />} />
      ) : slots.loading && !slots.data ? (
        <div className="timetable" aria-busy="true" aria-label="Loading slots">
          {[1, 2, 3, 4].map((i) => <SlotSkeleton key={i} />)}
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
          <div className={`timetable ${slots.loading ? 'is-refreshing' : ''}`}>
            {days.map((day) => (
              <section key={day} className="tt-day" aria-label={day}>
                <p className="tt-name">{day}</p>
                <div>{list.filter((s) => s.day === day).map((s) => <SlotCard key={s.id} slot={s} materials={meta.data?.materials} user={user} />)}</div>
              </section>
            ))}
          </div>
        </>
      )}
      <div className="below"><HowItWorks /><ZoneBoard /></div>
    </>
  );
}
