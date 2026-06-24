import type { CreditRating, CreditRatingChange } from '../types'

export const CREDIT_RATINGS: CreditRating[] = [
  {
    agency: 'S&P',
    rating: 'B-',
    outlook: 'Estable',
    date: '2026-06-10',
    grade: 'speculative',
    color: '#f59e0b',
    numericScore: 14,
  },
  {
    agency: "Moody's",
    rating: 'Caa1',
    outlook: 'Estable',
    date: '2025-07-17',
    grade: 'speculative',
    color: '#f97316',
    numericScore: 17,
  },
  {
    agency: 'Fitch',
    rating: 'B-',
    outlook: 'Estable',
    date: '2026-05-05',
    grade: 'speculative',
    color: '#f59e0b',
    numericScore: 14,
  },
  {
    agency: 'DBRS',
    rating: 'B (low)',
    outlook: 'Estable',
    date: '2024-11-25',
    grade: 'speculative',
    color: '#eab308',
    numericScore: 12,
  },
]

export const RATING_HISTORY: CreditRatingChange[] = [
  { agency: 'S&P', fromRating: 'CCC+', toRating: 'B-', date: '2026-06-10', direction: 'upgrade' },
  { agency: 'Fitch', fromRating: 'CCC+', toRating: 'B-', date: '2026-05-05', direction: 'upgrade' },
  { agency: 'S&P', fromRating: 'CCC', toRating: 'CCC+', date: '2025-12-17', direction: 'upgrade' },
  { agency: 'Moody\'s', fromRating: 'Caa3', toRating: 'Caa1', date: '2025-07-17', direction: 'upgrade' },
  { agency: 'Fitch', fromRating: 'CCC', toRating: 'CCC+', date: '2025-05-12', direction: 'upgrade' },
  { agency: 'Moody\'s', fromRating: 'Ca', toRating: 'Caa3', date: '2025-01-25', direction: 'upgrade' },
  { agency: 'DBRS', fromRating: 'CCC', toRating: 'B (low)', date: '2024-11-25', direction: 'upgrade' },
  { agency: 'S&P', fromRating: 'CCC-', toRating: 'CCC', date: '2024-03-15', direction: 'upgrade' },
]
