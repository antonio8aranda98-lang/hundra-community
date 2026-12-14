import { isEvent, type Post } from './content';

export type ActivityStatus = 'unconfirmed' | 'upcoming' | 'ongoing' | 'past';
const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
const madridDay = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Madrid',
});
const day = (value: string) => dateOnly.test(value) ? value : madridDay.format(new Date(value));

export function activityStatus(post: Post, now = Date.now()): ActivityStatus {
  const today = madridDay.format(new Date(now));
  if (!post.date) {
    // A month-only plan ends after its last scheduled month, without inventing a day.
    const lastMonth = post.endMonth || post.month;
    return lastMonth && lastMonth < today.slice(0, 7) ? 'past' : 'unconfirmed';
  }
  const end = post.endDate || post.date;
  // Date-only and all-day events include their final day in Madrid, including DST changes.
  const ended = post.allDay || dateOnly.test(end)
    ? day(end) < today
    : Date.parse(end) <= now;
  if (ended) return 'past';
  const started = post.allDay || dateOnly.test(post.date)
    ? day(post.date) <= today
    : Date.parse(post.date) <= now;
  return started ? 'ongoing' : 'upcoming';
}

function endOrder(post: Post): number {
  if (post.endDate || post.date) return Date.parse(post.endDate || post.date);
  const [year, month] = (post.endMonth || post.month || '').split('-').map(Number);
  return Date.UTC(year, month, 0, 23, 59, 59);
}

export function completedActivities(posts: Post[], now = Date.now()): Post[] {
  return posts.filter(p => p.published && ['charlas', 'torneos', 'quedadas'].includes(p.category) && activityStatus(p, now) === 'past')
    .sort((a, b) => endOrder(b) - endOrder(a));
}

export function upcomingActivities(posts: Post[], now = Date.now()): Post[] {
  return posts.filter(p => p.published && isEvent(p.category) && p.date && activityStatus(p, now) !== 'past')
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
}
