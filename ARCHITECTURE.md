# Architecture

## Boundaries

Next.js App Router renders public, account and administrator pages. Each private page and server mutation checks the caller independently. The shared account shell is navigation, not a security boundary. React request caching shares the cookie client and profile lookup within one render. The Next.js 16 proxy refreshes Supabase cookies. Protected data is fetched on demand with the signed-in user's identity. Server Actions validate data, call PostgreSQL or Storage and invalidate affected routes. No admin key or second API server is required.

The app uses local Manrope, Tailwind CSS, a customized shadcn-style Button with Radix Slot and class-variance-authority, Lucide icons, React Hook Form and Zod. Interactive islands manage the menu, form feedback and Recharts. Domain time, phone and pricing helpers live in src/lib/domain.ts. The database is authoritative even when a user bypasses the interface.

## Relationships

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : creates
    PROFILES ||--o{ RENTALS : requests
    DRONES ||--o{ DRONE_IMAGES : illustrates
    DRONES ||--o{ RENTALS : reserves
    LOCATIONS ||--o{ RENTALS : pickup
    RENTALS ||--o| FLIGHT_CHECKLISTS : latest
    PROFILES ||--o{ FLIGHT_CHECKLISTS : inspects
    RENTALS ||--o{ INSPECTION_LOG : preserves
    RENTALS ||--|{ RENTAL_STATUS_HISTORY : records
    PROFILES ||--o{ RENTAL_STATUS_HISTORY : changes
```

A drone UUID identifies one physical unit, even when two records have the same model name. A reservation also stores the booking-time model and pickup label. Foreign keys preserve history. Images are referenced by storage path. The current inspection is unique by rental. Each submission appends a JSON copy containing its inspector and timestamp.

## Authorization

- A trigger on auth.users inserts a profile from explicit metadata fields, always with the customer default. It requires an adult birth date, names and normalized phone. The application validates the numbering plan with libphonenumber-js. The database independently validates the Moldovan E.164 shape. Supabase Auth owns email and credentials.
- RLS and restricted column grants limit profile changes. Only the owner can bootstrap roles via SQL. A stable SECURITY DEFINER function reads the caller's profile without recursive policies. Definer functions use a fixed empty search path and qualified objects.
- Guests see active catalog records, permitted active points and availability. Catalog photography in Storage is public to anyone with its URL, including after deactivation. Administrators must remove photographs that should no longer be public.
- Customers see their bookings and associated history, including shared reasons. The passed RPC exposes only their inspection outcome. Raw notes, previous inspections and dashboard aggregates are admin-only. No application role has direct writes to rental, checklist, inspection log or history tables.
- Storage and PostgreSQL do not share a transaction. Unique filenames prevent accidental overwrites. A failed metadata insert triggers object removal. Removing an image first deletes metadata and then the object. If cleanup fails, reconcile the bucket against drone_images.storage_path using the owner console.

## Availability and pricing

The availability function returns one boolean without customer data. The booking function derives the customer from auth.uid(), takes shared locks on the drone and pickup point, checks visibility flags, verifies the start is still future and compares the displayed rate with the current rate. The caller's rate is only a stale-price check.

For half-open periods, overlap means new_start < old_end and new_end > old_start. The GiST exclusion constraint indexes drone equality and overlapping tstzrange values for pending, confirmed and active rows only. Shared row locks permit simultaneous booking attempts. PostgreSQL arbitrates conflicting inserts, including uncommitted competitors. A loser receives 23P01 mapped to a Romanian conflict message. A rollback also undoes the first history event. Adjacent intervals share an endpoint safely.

PostgreSQL calculates round(extract(epoch from end_at - start_at) × hourly_price_mdl / 3600, 2) using numeric arithmetic. The stored rate and total never depend on later edits. The form estimates using integer bani and elapsed seconds. There is no collection of payments. Local date/time inputs use Europe/Chisinau. Missing and repeated clock minutes are rejected to avoid silent ambiguity. The persisted interval is absolute. Keep browser, Node and PostgreSQL time zone data current.

## Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> confirmed
    pending --> rejected
    pending --> cancelled
    confirmed --> cancelled
    confirmed --> active
    active --> completed
    completed --> [*]
    rejected --> [*]
    cancelled --> [*]
```

Customer cancellation requires ownership, a reason and time before start. Administrators supply reasons for rejection and cancellation. Inspection and transition functions serialize on the same rental row. Confirmation and handover recheck resource flags. Activation requires a passing checklist, current time inside the interval and physical availability. The drone row lock and a partial unique index allow at most one active rental per unit, including overdue items. Time alone never records a return. Only the administrator can complete a rental.

## Statistics and navigation

Counts reflect the current database snapshot. Completed value is the all-time sum of completed totals, in MDL. Requests group by creation day, including cancelled requests, for today and the preceding 13 Chisinau calendar days. Current utilization is active handovers divided by all fleet records, including deactivated units. The chart handles an empty denominator separately. Catalog and management lists use 12-row pages. The homepage selects the latest three active drones. Category options are derived from catalog records and subject to the project's PostgREST row cap.