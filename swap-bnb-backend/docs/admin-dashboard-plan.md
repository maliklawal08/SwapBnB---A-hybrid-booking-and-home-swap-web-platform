# Admin Analytics + Control Plan

## Objectives
- Give admins a single dashboard that surfaces KPIs for users, listings, bookings, swaps, reviews, and payments at a glance.
- Provide deep-dive tables that mirror the traveler-facing catalog but with moderation controls (activate/deactivate, refund, block, etc.).
- Support data visualizations (bar/area/pie charts) plus export-ready tables for listings, users, transactions, swaps, and payouts.
- Keep access strictly admin-only: regular users never touch these routes or UI states.

## Data Inventory
| Domain | Metrics | Notes |
|--------|---------|-------|
| Users | total, new last 30d, blocked, verified, host/guest split | join on bookings/properties for engagement |
| Properties | total, active vs disabled, featured count, avg nightly rate, occupancy % | occupancy derived from bookings per property |
| Bookings | total, pending, confirmed, cancelled, revenue, ADR | ADR = totalPrice / nights |
| Swaps | total proposals, accepted, declined, completion rate | include average lead time |
| Payments | gross volume, deposit vs balance, refunds, outstanding balances | tie to bookings table |
| Reviews | total, flagged, avg rating | flagged = future moderation column |

## Backend Additions
1. **`GET /api/admin/stats/overview`**
   - Returns cards for each domain plus sparkline data for last 12 weeks.
   - Pulls from aggregated SQL queries (COUNT, SUM, AVG) with date filtering via SQLite strftime.
2. **`GET /api/admin/stats/trends`**
   - Provides arrays for bookings, swaps, revenue, payout volume grouped by month.
3. **`GET /api/admin/listings`**
   - Pagination + filters; returns property card data + owner info + occupancy %.
4. **`GET /api/admin/users`**
   - List with role/status filters, last activity (max booking updatedAt, message, etc.), total listings/bookings.
5. **`GET /api/admin/transactions`**
   - Combines bookings + payments; includes amount, type (deposit/balance/refund), payment status, guest/host names.
6. **`GET /api/admin/swaps`**
   - Mirrors swaps table with property titles, statuses, dates.
7. **`GET /api/admin/reviews`**
   - Exposes reviews with moderation status.
8. **`POST /api/admin/export/:entity`**
   - Streams CSV for selected dataset.

Each route sits behind `authenticate + requireAdmin`. Heavy queries should be read-only and support pagination params (`page`, `pageSize`, `sort`, `filter`).

## Frontend Experience
### Overview (single page)
- Header cards (users, listings, bookings, swaps, GMV, payouts) with deltas vs last month.
- **Bar chart**: bookings vs swaps per month.
- **Area chart**: revenue + payouts trend.
- **Pie charts**: listing status distribution, payment health.
- **Tables**: "At-risk bookings" and "Recent high-value transactions" with inline actions (confirm, refund, disable listing, block user).

### Detail Views
1. **Listings catalog**
   - Grid/table identical to traveler search but with admin-only columns (owner, status toggles, occupancy).
   - Bulk actions: disable, feature, delete.
2. **Users directory**
   - Table showing role, status, last login/activity, #properties, #bookings, average rating.
   - Quick filters: hosts, guests, flagged.
3. **Transactions**
   - Ledger view combining payments + refunds; timeline view for each booking; CSV export.
4. **Bookings center**
   - Kanban or tabbed table for pending/confirmed/completed/cancelled with conflict indicators.
5. **Swaps monitor**
   - Specialized board showing proposals awaiting response, upcoming swap dates, deposit status.
6. **Reviews moderation**
   - Queue for new reviews; buttons to archive/feature.

### Navigation & Access Control
- `AdminNavigation` swaps the default traveler nav; entry point remains `/admin`.
- Tabs or sidebar links for: Overview, Listings, Users, Bookings, Swaps, Transactions, Reviews, Settings.
- Every view enforces `user?.role === "admin"`; non-admins are immediately redirected.

## Implementation Steps
1. **Analytics SQL helpers**
   - Create `src/services/adminStats.ts` to centralize queries (counts, sums, group-bys).
2. **Routes**
   - Expand `src/routes/admin.ts` with the new endpoints, using helpers and pagination utilities.
3. **Frontend data hooks**
   - Build `useAdminDashboardData` hook to fetch overview/trends.
   - Add service methods for listings/users/transactions pages with query params.
4. **UI Components**
   - Generic chart components (BarChart, AreaChart, PieDonut) using lightweight libs (e.g., Recharts or custom SVG) to avoid heavy deps.
   - Reusable `AdminDataTable` with sorting, search, pagination, bulk actions.
5. **Pages**
   - `AdminDashboardPage` (overview) + new pages (`AdminListingsPage`, `AdminUsersPage`, `AdminTransactionsPage`, etc.).
   - Update router to include new routes and guard them.
6. **Testing**
   - Seed sample data for each table; add integration tests for analytics helpers; run UI smoke checks.

## Notes
- SQLite date math uses `strftime` for grouping; create helper queries for monthly grouping.
- Consider caching aggregated stats in memory with TTL if queries become heavy.
- Keep destructive actions (delete, refund, block) behind confirmation dialogs and log them for auditability.
