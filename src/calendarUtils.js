const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(date, options = {}) {
  const year = date.getFullYear();
  const month = monthNames[date.getMonth()];
  const day = String(date.getDate()).padStart(2, '0');
  if (options.monthName && options.yearOnly) return `${month} ${year}`;
  return `${year}-${String(date.getMonth() + 1).padStart(2, '0')}-${day}`;
}

export function buildCalendar(currentDate, view) {
  const start = new Date(currentDate);
  const days = [];

  if (view === 'Month') {
    const year = start.getFullYear();
    const month = start.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < 42; i += 1) {
      const date = new Date(year, month, i - startWeekday + 1);
      days.push({
        key: date.toISOString(),
        date: formatDate(date),
        label: `${monthNames[date.getMonth()]} ${date.getDate()}`,
        dayOfMonth: date.getDate(),
      });
    }
  } else if (view === 'Week') {
    const firstOfWeek = new Date(start);
    const weekday = start.getDay();
    firstOfWeek.setDate(start.getDate() - weekday);
    for (let i = 0; i < 7; i += 1) {
      const date = new Date(firstOfWeek);
      date.setDate(firstOfWeek.getDate() + i);
      days.push({
        key: date.toISOString(),
        date: formatDate(date),
        label: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      });
    }
  } else {
    const date = new Date(start);
    days.push({
      key: date.toISOString(),
      date: formatDate(date),
      label: date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
    });
  }

  return days;
}
