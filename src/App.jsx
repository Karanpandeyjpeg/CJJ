import { useEffect, useMemo, useState } from 'react';
import { buildCalendar, formatDate } from './calendarUtils';
import './styles.css';

const views = ['Month', 'Week', 'Day'];
const calendars = [
  { id: 'personal', label: 'Personal', color: '#3b82f6' },
  { id: 'work', label: 'Work', color: '#16a34a' },
  { id: 'family', label: 'Family', color: '#8b5cf6' },
  { id: 'fitness', label: 'Fitness', color: '#f97316' },
];

function App() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState('Month');
  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('personal-calendar-events');
    return saved ? JSON.parse(saved) : [];
  });
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('personal-calendar-theme');
    return saved || 'blue';
  });
  const [activeCalendars, setActiveCalendars] = useState(() => {
    const saved = localStorage.getItem('personal-calendar-filters');
    return saved ? JSON.parse(saved) : calendars.map((calendar) => calendar.id);
  });
  const [pendingTitle, setPendingTitle] = useState('');
  const [pendingTime, setPendingTime] = useState('09:00');
  const [pendingCalendar, setPendingCalendar] = useState('personal');
  const [pendingReminder, setPendingReminder] = useState(true);
  const [pendingReminderMinutes, setPendingReminderMinutes] = useState(15);
  const [notificationPermission, setNotificationPermission] = useState('default');

  useEffect(() => {
    localStorage.setItem('personal-calendar-events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('personal-calendar-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('personal-calendar-filters', JSON.stringify(activeCalendars));
  }, [activeCalendars]);

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!('Notification' in window)) return undefined;
    if (notificationPermission !== 'granted') return undefined;

    const interval = setInterval(() => {
      const now = new Date();
      events.forEach((event) => {
        if (!event.reminder || event.notified) return;
        const eventDate = new Date(`${event.date}T${event.time}`);
        const reminderTime = new Date(eventDate.getTime() - event.remindMinutes * 60000);
        if (now >= reminderTime && now < new Date(reminderTime.getTime() + 60000)) {
          new Notification(`Reminder: ${event.title}`, {
            body: `${event.time} • ${calendars.find((c) => c.id === event.calendar)?.label || 'Event'}`,
          });
          setEvents((prev) =>
            prev.map((existing) =>
              existing.id === event.id ? { ...existing, notified: true } : existing
            )
          );
        }
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [events, notificationPermission]);

  const calendarData = useMemo(() => buildCalendar(currentDate, view), [currentDate, view]);

  const addEvent = () => {
    if (!pendingTitle.trim()) return;
    const dateKey = formatDate(selectedDate);
    setEvents((prev) => [
      ...prev,
      {
        id: Date.now(),
        title: pendingTitle.trim(),
        date: dateKey,
        time: pendingTime,
        calendar: pendingCalendar,
        reminder: pendingReminder,
        remindMinutes: Number(pendingReminderMinutes),
        notified: false,
      },
    ]);
    setPendingTitle('');
  };

  const deleteEvent = (id) => setEvents((prev) => prev.filter((event) => event.id !== id));

  const toggleCalendar = (id) => {
    setActiveCalendars((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
    );
  };

  const requestPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then((permission) => setNotificationPermission(permission));
    }
  };

  const updateEventDate = (id, date) => {
    setEvents((prev) => prev.map((event) => (event.id === id ? { ...event, date } : event)));
  };

  const selectedDateString = formatDate(selectedDate);

  const visibleEvents = events.filter((event) => activeCalendars.includes(event.calendar));

  return (
    <div className="app" style={{ ...Object.fromEntries(Object.entries(getThemeStyles(theme)).map(([k, v]) => [k, v])) }}>
      <header className="app-header">
        <div>
          <p className="eyebrow">Personal Calendar</p>
          <h1>Plan your best days.</h1>
          <p className="subtitle">Selected day: {selectedDateString}</p>
        </div>
        <div className="controls">
          {views.map((item) => (
            <button key={item} className={view === item ? 'active' : ''} onClick={() => setView(item)}>
              {item}
            </button>
          ))}
        </div>
      </header>

      <main className="layout-grid">
        <section className="calendar-panel">
          <div className="panel-header">
            <button onClick={() => setCurrentDate((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}>&lt;</button>
            <div>
              <h2>{formatDate(currentDate, { monthName: true, yearOnly: true })}</h2>
              <p>{view} view • {visibleEvents.length} visible events</p>
            </div>
            <button onClick={() => setCurrentDate((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}>&gt;</button>
          </div>

          <div className="calendar-filters">
            {calendars.map((calendar) => (
              <button
                key={calendar.id}
                className={activeCalendars.includes(calendar.id) ? 'filter-active' : ''}
                style={{ borderColor: calendar.color, color: calendar.color }}
                onClick={() => toggleCalendar(calendar.id)}
              >
                {calendar.label}
              </button>
            ))}
          </div>

          <div className={`calendar ${view.toLowerCase()}`}>
            {calendarData.map((unit) => {
              const cellSelected = unit.date === selectedDateString;
              return (
                <div
                  key={unit.key}
                  className={`calendar-cell ${cellSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedDate(new Date(unit.date))}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const eventId = Number(event.dataTransfer.getData('text/plain'));
                    updateEventDate(eventId, unit.date);
                  }}
                >
                  <div className="cell-header">
                    <span>{unit.label}</span>
                    {view === 'Month' && <small>{unit.dayOfMonth}</small>}
                  </div>
                  <div className="events-list">
                    {visibleEvents.filter((event) => event.date === unit.date).map((event) => {
                      const calendar = calendars.find((c) => c.id === event.calendar) || calendars[0];
                      return (
                        <div
                          key={event.id}
                          className="event-chip"
                          draggable
                          onDragStart={(dragEvent) => dragEvent.dataTransfer.setData('text/plain', String(event.id))}
                          style={{ borderColor: calendar.color, background: `${calendar.color}1a` }}
                        >
                          <strong>{event.time}</strong>
                          <span>{event.title}</span>
                          {event.reminder && <span className="reminder-pill">{event.remindMinutes}m</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <aside className="sidebar">
          <div className="panel-header">
            <h2>Add event</h2>
          </div>
          <div className="form-group">
            <label>Event title</label>
            <input value={pendingTitle} onChange={(e) => setPendingTitle(e.target.value)} placeholder="Team sync, birthday, workout" />
          </div>
          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={selectedDateString}
              onChange={(e) => setSelectedDate(new Date(e.target.value))}
            />
          </div>
          <div className="form-group">
            <label>Time</label>
            <input type="time" value={pendingTime} onChange={(e) => setPendingTime(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Calendar</label>
            <select value={pendingCalendar} onChange={(e) => setPendingCalendar(e.target.value)}>
              {calendars.map((calendar) => (
                <option key={calendar.id} value={calendar.id}>{calendar.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group reminder-group">
            <label>
              <input type="checkbox" checked={pendingReminder} onChange={(e) => setPendingReminder(e.target.checked)} />
              Remind me
            </label>
            {pendingReminder && (
              <input
                type="number"
                min="1"
                max="120"
                value={pendingReminderMinutes}
                onChange={(e) => setPendingReminderMinutes(e.target.value)}
              />
            )}
          </div>
          <button className="primary-button" onClick={addEvent}>Save event</button>

          <div className="theme-panel">
            <h3>Personalize theme</h3>
            <div className="theme-options">
              {Object.keys(getThemeStyles()).map((key) => (
                <button key={key} className={theme === key ? 'theme-selected' : ''} onClick={() => setTheme(key)}>{key}</button>
              ))}
            </div>
          </div>

          <div className="notice-panel">
            <p>Drag an event onto any date to move it.</p>
            {'Notification' in window ? (
              <button className="secondary-button" onClick={requestPermission}>
                {notificationPermission === 'granted' ? 'Notifications enabled' : 'Enable reminders'}
              </button>
            ) : (
              <p className="note">Browser notifications are not supported here.</p>
            )}
          </div>

          <div className="panel-header">
            <h2>Upcoming events</h2>
          </div>
          {visibleEvents.length === 0 ? (
            <p className="empty-state">No events are visible. Enable a calendar filter or add events.</p>
          ) : (
            <ul className="event-list">
              {visibleEvents
                .slice()
                .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
                .map((event) => {
                  const calendar = calendars.find((c) => c.id === event.calendar) || calendars[0];
                  return (
                    <li key={event.id}>
                      <div>
                        <strong>{event.title}</strong>
                        <p>{event.date} • {event.time} • {calendar.label}</p>
                      </div>
                      <button className="delete-button" onClick={() => deleteEvent(event.id)}>×</button>
                    </li>
                  );
                })}
            </ul>
          )}
        </aside>
      </main>
    </div>
  );
}

function getThemeStyles(theme = 'blue') {
  return {
    blue: { '--accent': '#3b82f6', '--bg': '#eff6ff', '--surface': '#ffffff', '--text': '#0f172a' },
    green: { '--accent': '#16a34a', '--bg': '#ecfdf5', '--surface': '#ffffff', '--text': '#0f172a' },
    purple: { '--accent': '#8b5cf6', '--bg': '#f5f3ff', '--surface': '#ffffff', '--text': '#111827' },
    coral: { '--accent': '#f97316', '--bg': '#fff7ed', '--surface': '#ffffff', '--text': '#1f2937' },
  }[theme];
}

export default App;
