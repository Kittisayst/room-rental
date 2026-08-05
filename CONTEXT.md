# ລະບົບຈັດການຫ້ອງແຖວໃຫ້ເຊົ່າ

Room rental management system with two audiences: prospective tenants browsing a public landing page, and the landlord/staff managing rooms, tenants, contracts, and payments behind a login.

## Language

**Landing Page**:
The public, unauthenticated marketing page at `/` showing available rooms to prospective tenants, with its own visual design separate from the admin app.
_Avoid_: Welcome page, home page (ambiguous with the admin Dashboard, which used to live at `/`)

**Admin App**:
The existing internal tool (Dashboard, Rooms, Tenants, Contracts, Payments) now living under `/admin`, gated behind login.
_Avoid_: Dashboard (Dashboard is one page within the Admin App, not the whole app)

**Inquiry**:
A lead captured from the Landing Page when a prospective tenant submits their name and phone for a specific Room, right before being redirected to WhatsApp. Stored in its own sheet, fully separate from Tenant — an Inquiry never automatically becomes a Tenant.
_Avoid_: Lead, contact, request (Inquiry is the canonical term; it is distinct from a Tenant, which is someone who has actually moved in)

**Available Room**:
A Room with `Status = "ຫວ່າງ"`. Only Available Rooms are shown on the Landing Page — occupied or under-repair rooms are never publicly listed.
_Avoid_: Vacant room (use the existing `Status` enum value directly)

**Admin User**:
An account in the `Users` sheet that can log into the Admin App. All Admin Users have identical, full access — there is no role/permission tiering.
_Avoid_: Staff, owner, role (no such distinction exists in this system)

**Session Token**:
A random token issued on login, stored on the `Users` row (`Token`, `TokenExpiresAt`), sent with every Admin App request, and refreshed (rolling 7-day expiry) on each authenticated call.
_Avoid_: JWT, session cookie (neither is used — see ADR 0001)
