# The Cubicle portal test cases and demo data

This checklist covers the current frontend-only implementation. It uses local mock data and browser `localStorage`; it does not validate production authentication, database RLS, APIs, payments, or file storage.

## Test setup

```powershell
npm install
npm run dev
```

Open:

- Member portal: `http://localhost:3000/login`
- Admin portal: `http://localhost:3000/admin/login`

Demo authentication:

| Portal | Email | Password |
|---|---|---|
| Member | `ahmed@thecubicle.pk` | Any password with 4+ characters |
| Admin | `admin@thecubicle.pk` | Any password with 4+ characters |

## Seed data

### Members

| ID | Name | Email | Company | Space | Plan | Status |
|---|---|---|---|---|---|---|
| `member-ahmed` | Ahmed Khan | `ahmed@thecubicle.pk` | Northstar Studio | Office 7 | Private office | Active |
| `member-sara` | Sara Ahmed | `sara@mosaiclabs.pk` | Mosaic Labs | Office 4 | Dedicated office | Active |

### Rooms

| ID | Name | Type | Capacity | Floor | Hours |
|---|---|---|---:|---|---|
| `room-a` | Huddle Room A | Huddle room | 4 | Ground floor | 09:00–21:00 |
| `room-b` | Huddle Room B | Huddle room | 4 | First floor | 09:00–21:00 |
| `room-1` | Meeting Room 1 | Meeting room | 10 | Ground floor | 09:00–21:00 |
| `room-2` | Meeting Room 2 | Meeting room | 10 | First floor | 09:00–21:00 |

### Bookings

| ID | Member | Room | Status | Purpose |
|---|---|---|---|---|
| `booking-1` | Ahmed Khan | Huddle Room A | Confirmed | Product planning |
| `booking-2` | Ahmed Khan | Meeting Room 1 | Pending | Client review |

### Visitors

| ID | Visitor | Member | Status | Purpose |
|---|---|---|---|---|
| `visitor-1` | Sara Malik | Ahmed Khan | Expected | Client review |
| `visitor-2` | Bilal Ahmed | Ahmed Khan | Expected | Partnership meeting |
| `visitor-3` | Hina Raza | Sara Ahmed | Checked in | Workshop |

### Issues

| ID | Title | Category | Priority | Status | Location |
|---|---|---|---|---|---|
| `issue-1` | AC is not cooling | Facilities | High | In progress | Office 7 |

### Announcements

| ID | Title | Category | State |
|---|---|---|---|
| `ann-1` | Water supply maintenance | Emergency | Published and pinned |
| `ann-2` | April community breakfast | Event | Published |

### Invoices

| ID | Number | Member | Month | Amount | Status |
|---|---|---|---|---:|---|
| `invoice-1` | TC-2026-051 | Ahmed Khan | May 2026 | PKR 45,000 | Issued / member pending |
| `invoice-2` | TC-2026-041 | Ahmed Khan | April 2026 | PKR 45,000 | Paid |

## Member portal test cases

| ID | Test | Steps | Expected result |
|---|---|---|---|
| M-001 | Open login | Open `/login` | Login page loads with background image, Cubicle logo, glass card, and no redirect loop. |
| M-002 | Valid login | Enter `ahmed@thecubicle.pk`, password `demo1234`, submit | Browser navigates to `/dashboard`. |
| M-003 | Invalid email | Enter `ahmed`, submit | Inline email validation appears; no navigation. |
| M-004 | Short password | Enter a valid email and `123`, submit | Password validation appears; no navigation. |
| M-005 | Password visibility | Click the eye button | Password switches between hidden and visible. |
| M-006 | Remember me | Log in with Remember me selected, close/reopen the browser tab | Demo auth remains in local storage. |
| M-007 | Forgot password | Open Forgot password, submit a valid email | Demo success state and toast appear. |
| M-008 | Logout | Open profile menu and sign out | Browser returns to `/login`. |
| M-009 | Dashboard KPIs | Open dashboard and click Visitors, Bookings, Complaints, Announcements | Each card opens its related page. |
| M-010 | Dashboard issue KPI | Submit an issue, return to dashboard, click Complaints | Issues page opens and the submitted issue is visible in Sent issues. |
| M-011 | Room list | Open Book a room | Only Huddle Room A, Huddle Room B, Meeting Room 1, and Meeting Room 2 appear. |
| M-012 | No removed booking categories | Inspect booking tabs and room filters | Desks and Amenities are not available as booking choices. |
| M-013 | Create booking | Select a room, date `2026-11-10`, 10:00–11:00, purpose `Client planning`, confirm | Success toast appears, reference is shown, and booking appears in My bookings. |
| M-014 | Booking conflict | Try to create an overlapping booking for the same room/time | Form shows a conflict validation error and does not create a duplicate. |
| M-015 | Booking details | Open My bookings and select a booking | Detail drawer shows room, member, purpose, dates, times, status, and reference. |
| M-016 | Booking cancel | Cancel an eligible booking and confirm | Status changes to Cancelled and the list refreshes. |
| M-017 | Save schedule | Open My schedule, set arrival `09:00`, leaving `18:00`, weekdays Monday–Friday, effective date `2026-11-10`, save | Success toast appears and saved values remain visible. |
| M-018 | Invalid schedule | Set leaving time earlier than arrival time | Validation prevents saving. |
| M-019 | Register visitor | Add `Usman Tariq`, `Orbit Labs`, `2026-11-10`, `10:30`, `Client meeting` | Success notification appears and visitor appears under Upcoming visitors. |
| M-020 | Visitor edit/cancel | Edit a visitor, then cancel it | Updated details persist and cancelled status appears in history. |
| M-021 | Submit issue | Category Internet, title `Wi-Fi drops`, date `2026-11-10`, priority High, notes `Connection drops every few minutes`, submit | Loading state appears, form resets, toast says the issue was sent, and issue appears in Sent issues. |
| M-022 | Issue persistence | Submit an issue, stop dev server with Ctrl+C, restart, reopen Issues | The submitted issue remains in local storage and is visible. |
| M-023 | Issue timeline | Open an issue with admin updates | Reported, Assigned, In progress, and Resolved timeline is visible when applicable. |
| M-024 | Announcement filters | Open Announcements and switch All/Unread/category filters | Correct announcement cards are shown with Emergency red, General green, and Event purple styling. |
| M-025 | Mark announcement read | Open an unread announcement and mark it read | Read state changes and unread count updates. |
| M-026 | Invoice filters | Open Invoices and filter by April 2026 or May 2026 | Only invoices for the selected billing month appear. |
| M-027 | Invoice payment status | Select Paid for an issued invoice | Paid selection, timestamp, and confirmation toast appear in the invoice details. |
| M-028 | Profile update | Edit phone/company/profile details and save | Success toast appears and values remain after reload. |
| M-029 | Responsive member layout | Test desktop, tablet, and mobile widths | Desktop sidebar, mobile bottom navigation, one-column cards, drawers, and touch targets work. |

## Admin portal test cases

| ID | Test | Steps | Expected result |
|---|---|---|---|
| A-001 | Open admin login | Open `/admin/login` | Admin login page loads without redirecting to member login. |
| A-002 | Valid admin login | Enter `admin@thecubicle.pk`, password `demo1234`, submit | Browser navigates to `/admin/dashboard`. |
| A-003 | Admin dashboard KPIs | Open admin dashboard | Total members, active members, upcoming bookings, pending requests, open issues, and invoices to review are visible. |
| A-004 | KPI navigation | Click each admin KPI card | Related module opens with the correct context/filter. |
| A-005 | Approve booking | Open Bookings, select Pending, approve `booking-2` | Status becomes Confirmed, notification is created, and member-side status updates. |
| A-006 | Reject booking | Reject a pending booking | Status becomes Rejected and rejection reason is visible in details. |
| A-007 | Cancel booking | Cancel a confirmed booking and confirm dialog | Status becomes Cancelled. |
| A-008 | Booking drawer | Open any booking detail | Member, room, purpose, dates, times, status, and created date appear. |
| A-009 | Add member | Add `Priya Shah`, `priya@atlas.pk`, `+92 300 4445566`, `Atlas`, `Office 9`, `Private office` | Member appears in the list and survives reload. |
| A-010 | Edit member | Edit Priya’s company or assigned space | Updated value appears in Members and member details. |
| A-011 | Member status | Suspend or deactivate a member using the status control | Status badge updates immediately and a notification is created. |
| A-012 | Member details | Open a member row | Overview, information, bookings, visitors, and issues tabs show that member’s records. |
| A-013 | Add room | Add `Focus Room C`, Huddle room, capacity 4, Second floor, 09:00–21:00 | Room appears in admin Rooms and member room data. |
| A-014 | Edit room | Change capacity or description of Focus Room C | Updated room values appear immediately. |
| A-015 | Disable room | Disable a room | Room displays Disabled and is excluded from member room availability. |
| A-016 | Enable room | Re-enable the disabled room | Room becomes available again. |
| A-017 | Schedule list | Open Member schedules | Member arrival/leaving times and active weekdays are visible. |
| A-018 | Schedule calendar | Switch List to Calendar | Weekly schedule cards render for active weekdays. |
| A-019 | Visitor check-in | Check in an Expected visitor | Status changes to Checked in and timestamp is recorded. |
| A-020 | Visitor check-out | Check out a Checked in visitor | Status changes to Checked out and visitor moves to History. |
| A-021 | Issue update | Open issue-1, set status In progress, add `Technician assigned.` | New activity entry appears and member-facing issue state updates. |
| A-022 | Resolve issue | Set an issue to Resolved with a note | Resolved status and latest admin update appear in the member portal. |
| A-023 | Publish announcement | Create title `Friday breakfast`, body `Join us at 10 AM`, category Event, publish | Announcement appears in the library and member Announcements page. |
| A-024 | Draft announcement | Create an announcement with Publish immediately unchecked | Announcement remains Draft. |
| A-025 | Pin/archive announcement | Pin an announcement, then archive it | Pinned state and published/draft state update visibly. |
| A-026 | Assign invoice | Add invoice `TC-2026-060` for Ahmed, June 2026, PKR 45,000 | Invoice appears in admin and member billing history. |
| A-027 | Invoice filter | Filter by Paid, Unpaid, and billing month | Counts and rows update correctly. |
| A-028 | Verify payment | Verify a member-marked invoice with Bank transfer and reference `VER-001` | Invoice becomes Paid and payment reference appears in drawer. |
| A-029 | Notifications | Open Notifications and mark one notification read | Unread count decreases and read state persists. |
| A-030 | Mark all read | Click Mark all as read | All notifications become read. |
| A-031 | Admin logout | Use profile menu and sign out | Browser returns to `/admin/login`. |
| A-032 | Admin responsive layout | Test mobile width | Mobile admin navigation and stacked cards/tables remain usable. |

## Persistence test cases

| ID | Test | Steps | Expected result |
|---|---|---|---|
| P-001 | Member record persistence | Add a visitor or issue, press Ctrl+C in the terminal, run `npm run dev` again, reload | Record remains. |
| P-002 | Admin record persistence | Add a member, room, announcement, or invoice, restart dev server, reload | Record remains. |
| P-003 | Browser reload persistence | Create any record, close/reopen the page | Record remains in the same browser profile. |
| P-004 | Browser storage boundary | Open the app in a different browser or clear site data | Data may not appear; this is expected because storage is browser-local. |
| P-005 | Mock reset boundary | Call the demo reset/clear function if one is added later | Demo records are removed intentionally. |

## Recommended manual test order

1. M-001 through M-008: member authentication UI.
2. M-011 through M-023: member records and issue workflow.
3. A-001 through A-012: admin and member management.
4. A-013 through A-030: operations, communication, and billing.
5. P-001 through P-004: persistence after server restarts.
6. M-029 and A-032: responsive checks.

## Current storage boundary

The frontend mock service stores data in browser `localStorage` under `cubicle-demo:*`. `Ctrl+C` stops the Next.js process only; it does not clear browser storage. Data is intentionally not shared between different browsers, devices, or browser profiles and is not a substitute for a real database.
