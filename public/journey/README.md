# Journey Chapter Photos

Place real, optimized chapter photography under numbered folders matching each chapter in `data/journey.ts`:

```text
public/journey/
├── chapter-01/
├── chapter-02/
├── chapter-03/
├── chapter-04/
└── chapter-05/
```

## Image Guidelines

- **Dimensions:** `1600px` on the long edge (`1600x1200` for `landscape`, `1200x1500` for `portrait`, `1200x1200` for `square`).
- **Format & Budget:** `.webp` (preferred) or `.jpg`, keeping every file **under 250 KB**.
- **Privacy & Accuracy:** Use real photos and real stories only. Leave `photos: []` in `data/journey.ts` until real images exist (`"TODO"` photos show a dashed camera placeholder in development and are omitted automatically in production).
