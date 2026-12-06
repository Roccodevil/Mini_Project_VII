import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';

export const formatDate = (date, fmt = 'dd MMM yyyy') =>
  format(new Date(date), fmt);

export const formatTime = (date) =>
  format(new Date(date), 'hh:mm a');

export const formatRelative = (date) => {
  const d = new Date(date);
  if (isToday(d)) return `Today at ${format(d, 'hh:mm a')}`;
  if (isYesterday(d)) return `Yesterday at ${format(d, 'hh:mm a')}`;
  return formatDistanceToNow(d, { addSuffix: true });
};

export const formatCurrency = (amount, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount);

export const formatDuration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

export const formatCalories = (cal) =>
  `${cal.toLocaleString()} kcal`;

export const slugify = (str) =>
  str.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');

export const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

export const initials = (name) =>
  name
    ? name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase()
    : '?';

export const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
