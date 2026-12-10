import { slugifyCategory } from "@/lib/github/ringGeometry";
import type { GithubCategoryTotal } from "@/lib/github/types";

export interface CategoryListProps {
  categories: readonly GithubCategoryTotal[];
  range: { from: string; to: string };
}

export function CategoryList({ categories, range }: CategoryListProps) {
  if (categories.length === 0) return null;

  const hasRange = Boolean(range.from && range.to);

  return (
    <div>
      {hasRange ? (
        <p className="mb-4 text-left font-sans text-sm font-bold text-[#14110F] lg:text-right">
          {range.from} to {range.to}
        </p>
      ) : null}

      <ul className="space-y-2.5" aria-label="Contribution categories">
        {categories.map((cat) => {
          const slug = slugifyCategory(cat.name);
          return (
            <li
              key={cat.name}
              data-cat-hover={slug}
              className="flex items-start justify-between gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-[#14110F]/[0.04]"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: cat.color }}
                  className="mt-1 h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[#14110F]/15"
                />
                <div className="min-w-0">
                  <p className="truncate font-sans text-sm font-bold leading-tight text-[#14110F]">
                    {cat.name}
                  </p>
                  {cat.subtitle ? (
                    <p className="mt-0.5 truncate font-sans text-xs text-[#14110F]/60">
                      {cat.subtitle}
                    </p>
                  ) : null}
                </div>
              </div>

              <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#14110F]">
                {cat.count.toLocaleString("en-US")}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default CategoryList;
