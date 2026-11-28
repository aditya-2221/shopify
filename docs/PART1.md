# Part 1: Multipurpose Listing section

A reusable Shopify section that shows products, collections, blog articles or pages in a responsive, horizontally scrollable layout. Built on the Dawn theme.

## Files

| File | Purpose |
|---|---|
| `sections/multipurpose-listing.liquid` | Section markup, data resolution, schema |
| `snippets/multipurpose-card.liquid` | One card template shared by all four content types |
| `assets/multipurpose-listing.css` | Styles, scoped under `.mpl-section` |
| `assets/multipurpose-listing.js` | Vanilla JS slider, no dependencies |
| `locales/en.default.json` | Storefront strings under `sections.multipurpose_listing` |

## How to add it

1. Online Store, Themes, Customize.
2. On any template (Home, Page, Product, Collection, Blog) choose Add section, then Custom sections, then Multipurpose Listing.
3. Pick a content type. Only the matching source settings are shown.
4. Add it as many times as needed. Each instance has its own state.

## Merchant settings

- Content type: Products, Collections, Blog articles, Pages.
- Source: product picker or a collection (products), collection picker, blog picker, or one Page block per page.
- Heading, subheading, small label, maximum items (2 to 12).
- Desktop cards per row (3, 4, 5). Tablet follows automatically (2 or 3). Mobile card width (peek, wide, full).
- Card spacing, image shape (portrait, square, landscape).
- Card style: Editorial, Elevated card, or Text over image.
- Heading style: Colour panel or Plain.
- Second product image on hover (products, mouse devices).
- Toggles: slider, navigation arrows, progress bar and counter, View all link.
- CTA text and URL. If the URL is empty it falls back to all products, all collections or the chosen blog.
- Background, text, heading panel and accent colours. Top and bottom padding.

## Card content per type

| Type | Card shows |
|---|---|
| Products | Image, vendor, title, price ("From" when variants differ), compare-at price, Sale or Sold out badge, optional metafield highlight line, link |
| Collections | Image (falls back to the first product image), product count, title, tagline metafield or description, link |
| Articles | Featured image, published date (`<time>`), title, excerpt (falls back to content), link |
| Pages | Image (block image, then metafield), "Discover" label, title, description or content excerpt, link |

Missing images render a placeholder. Optional fields are skipped when empty.

## Shopify Admin setup (metafields)

Create these in Settings, Custom data. They are optional and the section works without them.

1. **Product metafield definition**
   - Name: Highlight. Namespace and key: `custom.highlight`. Type: Single line text.
   - Populate it on a test product (for example "Hand-finished in small batches").
   - Shown as an italic line under the product title.
2. **Collection metafield definition**
   - Name: Tagline. Namespace and key: `custom.tagline`. Type: Single line text.
   - Populate it on a test collection. It replaces the collection description on the card.
3. **Page metafield definition (optional)**
   - Name: Featured image. Namespace and key: `custom.featured_image`. Type: File (image).
   - Used when a Page block has no image picked.

Dynamic sources: in the Theme Editor, the heading and subheading text fields can be connected to metafields with the dynamic source icon on templates that have a resource context (for example a collection metafield on the collection template). The pickers (products, collections, blog, pages) are the dynamic content sources for the cards.

## Templates and JSON

The section has a `presets` entry, so it can be added to any JSON template. A JSON template lists section instances by id and type, and the `order` array sets their sequence:

```json
{
  "sections": {
    "featured_picks": {
      "type": "multipurpose-listing",
      "settings": {
        "content_type": "products",
        "heading": "Featured picks",
        "desktop_columns": "4"
      }
    }
  },
  "order": ["featured_picks"]
}
```

`type` must match the file name in `sections/`. Page cards are stored as blocks (`"blocks"` plus `"block_order"`). To restrict where it appears, add `"enabled_on": { "templates": ["index", "collection"] }` to the schema.

## Handling unavailable or unpublished content

- Pickers return only resources that are published to the Online Store sales channel. Unpublished, archived or deleted items are skipped without leaving empty cards.
- Sold-out products are still shown with a "Sold out" badge.
- A deleted or unpublished page leaves its block empty, and the block is skipped.
- If nothing renders, the section is hidden on the live store. In the Theme Editor a hint is shown instead.
- Cards never print empty price, excerpt, date or image markup.

## Performance and maintainability

- Images use `image_url` with a `srcset` of 300 to 900 px and a `sizes` attribute matching the layout, so each device downloads one right-sized image. Width and height are emitted to avoid layout shift.
- Cards in the first two sections on the page load eagerly (the ones in view). Everything else is `loading="lazy"`.
- One shared card snippet means a design change happens in one place.
- CSS and JS are loaded as theme assets, scoped under `.mpl-section` and `.mpl-*` names, with no app dependencies.
- Colours come from section settings via CSS custom properties. Fonts follow the theme's heading and body fonts.
- JS uses one `AbortController` and `ResizeObserver` per instance, a single boot guard for document listeners, `requestAnimationFrame` throttling, and cleanup on `shopify:section:unload`.
- Reduced-motion users get no reveal animation and instant scrolling.
- Desktop mouse users can drag the slider. Touch devices use native swipe. A drag never triggers a card link.
- Soft edge fades appear only on the sides that still have hidden cards.

## Accessibility

- Cards are list items, each with a single link (the title) stretched over the card.
- The scroller is a labelled region and is keyboard focusable, so arrow keys scroll it.
- Arrow buttons have labels, `aria-controls`, and a visible disabled state at both ends.
- Image alt text comes from the image, falling back to the resource title.
- The progress bar and counter are decorative and hidden from assistive tech.

## Testing

1. Add four instances to one page, one per content type. Scroll and use arrows on each: only that instance moves.
2. Resize from 1440 px down to 320 px. Check there is no page-level horizontal scrollbar.
3. Touch emulation: swipe works, cards snap.
4. Turn off slider, arrows, progress and View all in turn.
5. Select cards in the editor and reorder Page blocks.
6. Keyboard: Tab to the scroller, press left and right arrows, then Tab to each card.
7. Unpublish a product and a page: they should disappear without errors.
8. Run `shopify theme check` before submitting.

## Known limitations

- Page content has no native featured image, so a block image or the `custom.featured_image` metafield is needed for a photo.
- Only English locale strings are included. Other languages fall back to English.
- Visual screenshots must be captured from your own development store; they were not generated here.
