# Yatra Himalaya — Product

## Product
Single-company tourism operator site for **Yatra Himalaya**: Himalayan treks, cultural tours, and travel info focused on Nepal (with secondary destinations).

## Users
- Travelers browsing destinations, regions, treks, and tours
- Company admins managing content, media, inquiries, and branding

## Core jobs
- Discover destinations via navbar mega-menu and country/region/trek pages
- Inquire / book interest from trek and tour detail pages
- Admin: CRUD countries, regions, treks, tours, galleries, travel info

## Constraints
- Postgres + Prisma backend (Express); Next.js frontend
- No multi-tenant / no MongoDB at runtime
- Local uploads volume; Docker for VPS deploy
- Brand: Yatra Himalaya must read as hero-level on marketing surfaces

## Out of scope for this cycle
- Rebuilding the entire admin design system from scratch
- Real-time booking/payment checkout
