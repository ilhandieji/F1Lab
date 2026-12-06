---
name: ui-review
description: Reviews F1Lab UI changes for layout, Persian RTL, loading and empty states, navigation, and reuse of existing components and assets. Use when the user asks for a UI review, visual check, or frontend pass on a page or component.
disable-model-invocation: true
---

# UI review

Review the changed interface. Do not restyle unrelated screens.

1. Read the changed page, its layout, and the components it renders. Current routes are `/` and `/grid/[slug]`.
2. Check desktop and a narrow mobile width. Watch the season grids, which drop columns below `md`.
3. Check Persian RTL only where Persian copy exists. That region needs `dir="rtl"`, logical spacing, and readable Latin names and numbers. The current shell is English and `lang="en"`.
4. Check loading, empty, and error states. Grid routes use `GridSkeleton`. Constructor standings use `emptyMessage`. There is no `error.tsx`.
5. Follow navigation. Season tabs must stay in `?tab=drivers|activity|constructors`. Year changes must stay on `/grid/{year}` for 1950–2026. An invalid slug must reach `notFound()`.
6. Check that the change reuses `globals.css` tokens, existing grid components, `cn`, and local files in `public/assets` or `public/ferrariBackground.webp`.
7. Report each visual issue with the file and what to change. Include the validation you actually ran, and say what you could not open in a browser.
