# RE:BUILD

Landing page for RE:BUILD modular footwear, built with Astro 7.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

## Structure

- `src/components/` one component per section; `ui/` holds Button (rolling label), Split (build-time word masks), Logo (self-drawing strokes) and Icon (Phosphor).
- `src/data/builder.ts` builder options. Set `price` on each option and the summary total appears automatically.
- `src/scripts/motion.ts` Lenis smooth scroll plus every scroll-linked effect, run from one frame loop.
- `src/styles/global.css` tokens (60-30-10 palette, motion curves) and all styles.

## Motion

Every effect respects `prefers-reduced-motion` and hover effects only run on devices with a real pointer.

| Moment | Purpose |
| --- | --- |
| Hero entrance: words rise, photo unmasks, logo draws | First impression, once |
| Exploded diagram pinned while parts scroll past | Explains how the system works |
| Manifesto words light as you read | Reading emphasis |
| Loop line traces Ship, Swap, Return | Shows the sequence |
| Prices count up | Makes the saving land |
| Builder code segments roll on change | Confirms what changed |
| Button label roll, link underlines, tile arrow swap, magnetic CTAs | Hover feedback |

## Still to supply

Prices (`src/data/builder.ts`), size range, cart and signup endpoints (marked `Hook the real ... call in here`), base photos (`src/components/Bases.astro`), weight, social links, discount, year.
