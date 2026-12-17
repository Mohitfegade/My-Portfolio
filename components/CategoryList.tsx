import { slugifyCategory } from "@/lib/github/ringGeometry";
import type { GithubCategoryTotal } from "@/lib/github/types";

export interface CategoryListProps {
  categories: readonly GithubCategoryTotal[];
  range?: { from: string; to: string };
}

function groupCategories(
  categories: readonly GithubCategoryTotal[],
): GithubCategoryTotal[] {
  if (categories.length <= 6) {
    return [...categories];
  }

  const topSix = categories.slice(0, 6);
  const rest = categories.slice(6);
  const otherCount = rest.reduce((sum, cat) => sum + cat.count, 0);
  const restNames = rest.map((cat) => cat.name.trim()).filter(Boolean);
  const otherSubtitle =
    restNames.length > 0 && restNames.length <= 3
      ? restNames.join(", ")
      : `${rest.length} categories`;

  return [
    ...topSix,
    {
      name: "Other",
      subtitle: otherSubtitle,
      color: "#8C867E",
      count: otherCount,
    },
  ];
}

export function CategoryRowContent({
  category,
}: {
  category: GithubCategoryTotal;
}) {
  return (
    <>
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          style={{ backgroundColor: category.color }}
          className="h-[14px] w-[14px] shrink-0 rounded-[3px] border border-[#14110F]/15"
        />
        <div className="min-w-0">
          <p className="truncate font-sans text-[15px] font-bold leading-[1.1] text-[#14110F]">
            {category.name}
          </p>
          {category.subtitle ? (
            <p className="truncate font-sans text-[12px] leading-[1.15] text-[#14110F]/60">
              {category.subtitle}
            </p>
          ) : null}
        </div>
      </div>

      <span className="shrink-0 font-mono text-[14px] font-bold tabular-nums text-[#14110F]">
        {category.count.toLocaleString("en-US")}
      </span>
    </>
  );
}

export function CategoryList({ categories }: CategoryListProps) {
  if (categories.length === 0) return null;

  const visibleCategories = groupCategories(categories);

  return (
    <div>
      <ul className="space-y-0" aria-label="Contribution categories">
        {visibleCategories.map((cat, idx) => {
          const slug = slugifyCategory(cat.name);
          return (
            <li
              key={`${cat.name}-${idx}`}
              data-cat-hover={slug}
              className="flex h-[31px] items-center justify-between gap-2.5 rounded-lg px-1.5 transition-colors hover:bg-[#14110F]/[0.04]"
            >
              <CategoryRowContent category={cat} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default CategoryList;
