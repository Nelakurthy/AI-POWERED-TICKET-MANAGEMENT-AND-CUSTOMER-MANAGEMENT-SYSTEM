# SmartDesk AI – Figma UI Design Guide

Use this guide when creating the matching Figma design file. The React implementation uses the same core palette and theme tokens.

## Figma setup
- Create a Design file named `SmartDesk AI – UI Refresh`.
- Desktop frame: 1440 × 900.
- Tablet frame: 1024 × 768.
- Mobile frame: 390 × 844.
- Use Auto Layout for navigation, cards, forms, tables, and chat messages.

## Light theme
- App background: `#F8FAFC`
- Surface/card: `#FFFFFF`
- Soft surface: `#F1F5F9`
- Main text: `#1E293B`
- Muted text: `#64748B`
- Border: `#E2E8F0`
- Primary blue: `#2563EB`
- Primary hover: `#1D4ED8`

## Dark theme
- App background: `#0F172A`
- Surface/card: `#1E293B`
- Soft surface: `#263449`
- Main text: `#F1F5F9`
- Muted text: `#A8B6C9`
- Border: `#334155`
- Primary blue: `#60A5FA`

## Components to design
1. Admin dashboard: sidebar, top bar, metric cards, ticket chart, recent tickets table.
2. Agent dashboard: assigned tickets, priority/status filters, workload summary.
3. Customer dashboard: create-ticket action, ticket summary, ticket history.
4. Login and registration: centered form card, validation states, clear primary action.
5. AI Assistant: conversation panel, message bubbles, composer, typing indicator.
6. Shared components: buttons, inputs, status badges, tables, notification panel, theme toggle.

## Motion guidance
- Page entrance: 350–450 ms fade + small vertical movement.
- Card hover: 180–240 ms, translate up 3–4 px.
- Button hover: 150–200 ms, subtle lift/shadow.
- Theme change: 200–250 ms colour transition.
- Keep motion subtle and respect reduced-motion preferences.

The Figma file itself must be created in the user's Figma account; this guide supplies the design specification for that file.

## Theme toggle placement
The theme toggle is intentionally fixed at the bottom-right so it does not cover dashboard header actions such as Logout, Refresh, or navigation buttons.

## Navigation troubleshooting
The React routes and existing page navigation handlers are preserved. If a destination page opens but its data is missing, check that the Django backend is running and inspect the browser DevTools Console and Network tabs for failed API requests (401/403/404/500 or connection errors). A theme stylesheet cannot restore data when the API request fails.
