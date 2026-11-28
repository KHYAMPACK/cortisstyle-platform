# Clothing Storefront Guidelines

Instructions for an AI coding agent building or reviewing an online clothing store.

## How to use this file

- Treat every rule as a requirement unless the project brief says otherwise.
- Before writing UI, read the project's existing design tokens (colors, fonts, spacing) and reuse them.
- When a rule cannot be met (missing backend feature, client decision), say so in your summary instead of skipping it silently.
- When finished, run the "Review checklist" at the bottom and report which items pass, fail, or do not apply.

## Project context (fill in before handing over)

- Framework and hosting:
- Backend / database:
- Payment provider:
- Shipping carriers and regions:
- Languages and currency:
- Return policy (days, who pays):

## 1. Data model

- Model each product as a parent with variants. A variant is one size × color combination.
- Store stock, SKU and price per variant, not per product.
- Store images per color, so switching color switches the gallery.
- Fetch categories, shipping options and payment methods from the backend. Never hardcode them.
- Use dynamic routes: `/products/[handle]` and `/collections/[handle]` (or the project's equivalent).
- Return a real 404 for unknown product or category handles. Do not redirect to the homepage.

## 2. Navigation and header

- Keep the cart icon visible at all times, including on mobile. Do not put it inside the hamburger menu.
- Update the cart count live, and mark it `aria-live="polite"`.
- Show the shopper where they are: highlight the current category and add breadcrumbs on product pages.
- On mobile, open menus by tap, never by hover.
- For a mega menu, keep it open while the pointer is over either the trigger or the panel.

## 3. Product listing pages

- Provide filters for size, color and price as a minimum. On mobile, put filters in a drawer.
- Keep filter and sort state in the URL so it survives reload, back navigation and sharing.
- Use crawlable, SEO-friendly URLs for pagination.
- Show color swatches on product cards when a product has several colors.
- When a shopper filters by a color, show that color's image on the card and preselect it on the product page.
- Show a loading state while fetching, and a helpful empty state with suggestions when nothing matches.

## 4. Product page

### Variant selection
- Render each size as its own button. Do not use a dropdown.
- Render colors as swatches.
- Show unavailable sizes as disabled, not hidden.
- Keep "Add to Cart" disabled until all required options are chosen, and tell the shopper which one is missing.
- Hide a selector entirely when only one option exists.

### Sizing
- Link a size guide next to the size selector. Include how to measure and size conversions.
- State the fit (slim, regular, oversized) and the model's height and worn size.

### Images
- Provide at least 3–5 images per product, from several angles.
- Include at least one image of the garment worn by a person.
- Give each color its own images.
- Support zoom, and use images with enough resolution for it.
- Use thumbnails to show that more images exist.
- On mobile, keep the main image, swatches and thumbnails within one viewport.

### Buy section
- Make the price and the "Add to Cart" button the most prominent elements.
- Keep the buy section to essential information and options.
- Near the buy section, show: estimated delivery date, shipping cost or free-shipping threshold, and a link to the return policy.
- After "Add to Cart", stay on the product page and show a confirmation.

### Description
- Write plain, specific copy. Avoid marketing filler.
- Break long descriptions into headed sections, mixing short paragraphs and bullet lists.
- Always include fabric composition and care instructions.
- On mobile, use collapsible sections on one page. Do not split the product page into subpages.

### Reviews (if the store has them)
- Show a clickable star average near the top that jumps to the reviews.
- Show a rating distribution, and let shoppers filter by star rating.
- Let reviewers upload photos, and show those photos at the top of the reviews section.
- Do not require an account to write a review.

### Cross-sells
- Separate "similar items" from "goes with this" into two sections.
- Put full-width cross-sell sections at the bottom of the page.

## 5. Cart

- The add-to-cart confirmation shows the product thumbnail, name, chosen size and color, and a clear "View Cart" action.
- Each cart line shows a large thumbnail, size, color, unit price and a link back to the product page.
- Allow quantity change and removal directly in the cart.
- Show the full order cost, or a clear estimate, including shipping.
- Show how far the shopper is from free shipping, when a threshold exists.
- Persist the cart between visits. If an item's price or stock changed, tell the shopper.
- Keep promotions in the cart secondary to the checkout button.
- Clear all cart state (context, storage, cache) once an order is placed.

## 6. Checkout

### Flow
- Offer guest checkout and make it the most prominent option.
- Offer account creation after the order is placed, not before.
- Keep to about three steps: shipping details, delivery and payment, review.
- Show a running order summary on every step.
- Make completed steps editable without losing data.
- Always provide a way back to the cart.

### Forms
- Use one "Full name" field and one phone field. Explain why the phone number is needed.
- Use the shipping address as the billing address by default.
- Hide "Address line 2" and the coupon field behind links.
- Place labels above fields and keep them visible. Mark both required and optional fields.
- Set correct `autocomplete`, `inputmode` and `type` attributes so autofill and mobile keyboards work.
- Validate fields as the user leaves them. On error, keep everything typed, scroll to the first error, and write a message specific to the problem.
- Never ask for the same information twice.
- Make newsletter sign-up optional and unchecked.

### Shipping and payment
- Show every shipping option on the page with its cost and an expected delivery date, not a speed label.
- Offer at least one alternative to card payment where the provider supports it.
- Label the final button precisely ("Place order" versus "Continue to payment").
- Apply eligible discounts automatically where possible.
- Handle out-of-stock at checkout with a specific message and a way forward.

### Confirmation
- Show full order details on the confirmation page and in the confirmation email.

## 7. Mobile

- Minimum touch target is 44×44px.
- Use a sticky "Add to Cart" bar on product pages.
- Pad sticky bottom elements with `env(safe-area-inset-bottom)`.
- Keep images under roughly 500KB on mobile.

## 8. Performance

- Serve responsive, compressed images in modern formats.
- Lazy-load images below the fold. Load the main product image eagerly.
- Render product data on the server.
- Invalidate caches when price or stock changes, so shoppers never see stale values.
- Handle loading, error and empty states for every data request.
- Measure Core Web Vitals (LCP, INP, CLS) and fix regressions before shipping.

## 9. SEO

- Add `Product` JSON-LD with name, images, price, currency, availability and SKU.
- Add unique title, meta description and Open Graph tags per product and category.
- Put product name, price with currency and stock status in the server-rendered HTML.
- Generate a sitemap and use canonical URLs for filtered and paginated pages.

## 10. Accessibility

- Every icon-only button (cart, search, menu, wishlist) has an `aria-label`.
- The whole path from product page to order confirmation works by keyboard alone.
- Swatches expose the color name as text, not only as a color.
- Use native inputs for variants where practical (radio buttons for size).
- Meet WCAG AA contrast for text and controls.

## 11. Trust

- Show the return policy, delivery times and contact details where shoppers can find them without searching.
- Show a secure-payment indication near payment fields.
- Never add costs at the last step that were not shown earlier.
- Do not use fake urgency, pre-checked extras or hidden subscription terms.

## Review checklist

Report each as pass / fail / n/a.

- [ ] Variants modelled per size × color with per-variant stock
- [ ] Unknown product URL returns 404
- [ ] Cart icon always visible, count updates live
- [ ] Filters for size, color, price; state kept in URL
- [ ] Sizes are buttons, colors are swatches, sold-out sizes shown disabled
- [ ] Size guide linked beside the size selector
- [ ] 3+ images per product, including on-model, per color
- [ ] Delivery estimate, shipping cost and returns link near the buy button
- [ ] Shopper stays on product page after adding to cart
- [ ] Cart lines show size, color, thumbnail and product link
- [ ] Full order cost visible in cart
- [ ] Guest checkout available and prominent
- [ ] Checkout is about three steps with a running summary
- [ ] Form errors keep user input and point to the field
- [ ] Shipping options show cost and delivery date
- [ ] Cart cleared after order; full details on confirmation page and email
- [ ] 44px touch targets; sticky add-to-cart on mobile
- [ ] Images compressed and lazy-loaded below the fold
- [ ] Product JSON-LD, meta and Open Graph tags present
- [ ] Icon buttons labelled; checkout usable by keyboard

## Sources for deeper detail

Consult these when a rule needs more context. Do not copy their text into the product.

- Medusa storefront best practices (developer patterns, per-component reference files): https://github.com/medusajs/medusa-agent-skills
- Baymard, 35 e-commerce UX best practices: https://baymard.com/learn/ecommerce-ux-best-practices
- Baymard free research articles: https://baymard.com/research-articles
- Baymard topic overviews: https://baymard.com/research/product-page , https://baymard.com/research/ecommerce-product-lists , https://baymard.com/research/checkout-usability
- Baymard apparel industry page: https://baymard.com/industries/apparel-ux
- Baymard annotated design examples: https://baymard.com/ecommerce-design-examples
