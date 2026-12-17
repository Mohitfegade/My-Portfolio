"use client";

import { useId } from "react";

export interface LeafShadowsProps {
  /** "under" renders over the mat below the book (~0.65); "over" renders over the book (~0.30). */
  layer?: "under" | "over";
  inView?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

interface LeafCluster {
  id: string;
  opacity?: number;
  d: string;
}

/**
 * 11 original leaf-cluster silhouettes sized ~3.5c-6.5c across the stage (~40% coverage),
 * colored `rgb(8, 45, 22)` with crisp-soft blur (9-10px).
 */
const LEAF_CLUSTERS: readonly LeafCluster[] = [
  {
    id: "tl-main",
    d: [
      "M -30 -20 C 90 30 220 110 345 210 C 285 212 195 170 110 118 C 30 68 -15 24 -30 -20 Z",
      "M 45 -24 C 155 -10 250 32 325 98 C 240 105 150 82 78 34 C 48 12 36 -10 45 -24 Z",
      "M -25 45 C 72 52 162 92 238 164 C 154 176 74 152 6 106 C -20 88 -30 64 -25 45 Z",
      "M 118 72 C 218 76 308 118 378 192 C 292 202 204 178 136 128 C 114 112 108 90 118 72 Z",
    ].join(" "),
  },
  {
    id: "tl-mid-spray",
    d: [
      "M 210 -22 C 298 -20 382 14 446 72 C 370 84 294 64 232 22 C 210 8 202 -10 210 -22 Z",
      "M 318 42 C 406 46 488 86 546 154 C 468 162 390 138 334 90 C 314 74 308 56 318 42 Z",
      "M 366 155 C 446 156 520 186 576 244 C 502 252 430 230 378 188 C 362 174 358 164 366 155 Z",
    ].join(" "),
  },
  {
    id: "upper-center-dapple",
    opacity: 0.78,
    d: [
      "M 560 72 C 635 66 710 88 766 138 C 700 152 630 142 574 106 C 560 96 554 82 560 72 Z",
      "M 642 152 C 718 148 788 176 838 232 C 770 242 702 224 652 184 C 638 172 634 160 642 152 Z",
    ].join(" "),
  },
  {
    id: "tr-main",
    d: [
      "M 1640 -22 C 1518 32 1388 112 1254 222 C 1316 218 1404 176 1490 120 C 1574 64 1622 20 1640 -22 Z",
      "M 1562 -28 C 1456 -12 1358 32 1280 98 C 1364 105 1450 80 1522 32 C 1552 12 1566 -10 1562 -28 Z",
      "M 1632 48 C 1538 56 1448 94 1372 170 C 1454 182 1536 160 1604 112 C 1628 94 1640 70 1632 48 Z",
      "M 1468 78 C 1370 84 1280 124 1206 198 C 1290 208 1378 182 1446 132 C 1468 116 1476 96 1468 78 Z",
    ].join(" "),
  },
  {
    id: "tr-mid-branch",
    d: [
      "M 1345 178 C 1265 174 1190 198 1130 250 C 1200 264 1272 252 1330 212 C 1346 200 1352 188 1345 178 Z",
      "M 1435 248 C 1355 248 1282 276 1226 334 C 1298 344 1370 326 1424 284 C 1438 272 1442 258 1435 248 Z",
      "M 1585 215 C 1502 222 1428 258 1372 322 C 1450 328 1524 304 1574 258 C 1590 242 1594 228 1585 215 Z",
    ].join(" "),
  },
  {
    id: "mid-left-spray",
    d: [
      "M -36 330 C 48 304 138 306 218 342 C 152 372 74 380 2 366 C -22 360 -38 344 -36 330 Z",
      "M 64 275 C 152 256 238 268 312 314 C 242 338 164 338 96 310 C 72 300 58 286 64 275 Z",
      "M -28 415 C 58 400 144 412 220 456 C 152 480 74 478 4 452 C -20 442 -34 428 -28 415 Z",
      "M 102 385 C 190 376 276 398 346 452 C 272 470 194 462 128 426 C 106 414 96 398 102 385 Z",
    ].join(" "),
  },
  {
    id: "mid-center-dapple",
    opacity: 0.72,
    d: [
      "M 470 360 C 546 350 622 372 678 422 C 610 438 540 428 484 392 C 470 382 464 370 470 360 Z",
      "M 960 315 C 1036 308 1110 332 1164 384 C 1094 396 1024 382 970 346 C 956 336 952 324 960 315 Z",
      "M 860 510 C 936 502 1012 526 1066 576 C 998 590 928 576 874 540 C 860 530 854 518 860 510 Z",
    ].join(" "),
  },
  {
    id: "mid-right-edge",
    d: [
      "M 1635 390 C 1552 380 1470 404 1408 456 C 1480 474 1554 466 1618 428 C 1636 416 1642 402 1635 390 Z",
      "M 1615 495 C 1534 494 1458 522 1400 578 C 1472 590 1546 576 1602 534 C 1618 522 1622 508 1615 495 Z",
    ].join(" "),
  },
  {
    id: "bl-main",
    d: [
      "M -36 925 C 72 850 192 764 322 648 C 266 654 188 696 112 756 C 28 820 -18 874 -36 925 Z",
      "M -40 832 C 46 752 138 684 232 638 C 166 628 88 656 18 712 C -18 742 -40 788 -40 832 Z",
      "M 42 930 C 142 908 234 860 306 792 C 226 788 146 814 78 864 C 50 884 34 908 42 930 Z",
      "M 134 824 C 232 808 322 762 396 688 C 314 680 228 708 160 762 C 136 782 126 804 134 824 Z",
    ].join(" "),
  },
  {
    id: "bl-dapple",
    opacity: 0.78,
    d: [
      "M 354 832 C 426 830 496 802 552 750 C 488 738 420 754 366 796 C 352 808 346 820 354 832 Z",
      "M 442 742 C 518 736 588 706 642 652 C 574 642 504 662 452 706 C 438 718 432 732 442 742 Z",
    ].join(" "),
  },
  {
    id: "br-main",
    d: [
      "M 1640 890 C 1536 826 1424 752 1304 648 C 1356 652 1430 690 1504 744 C 1584 802 1624 846 1640 890 Z",
      "M 1632 786 C 1548 724 1458 670 1368 632 C 1432 618 1508 638 1576 686 C 1612 712 1634 748 1632 786 Z",
      "M 1548 930 C 1448 912 1356 866 1282 798 C 1362 792 1442 818 1510 866 C 1538 886 1554 908 1548 930 Z",
    ].join(" "),
  },
];

export function LeafShadows({
  layer = "over",
  inView = true,
  reducedMotion = false,
  className = "",
}: LeafShadowsProps) {
  const rawId = useId();
  const filterId = `leaf-blur-${layer}-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const isRunning = inView && !reducedMotion;

  const isUnder = layer === "under";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${
        isUnder ? "z-[2]" : "z-[40]"
      } ${className}`.trim()}
      style={{
        mixBlendMode: "multiply",
        opacity: isUnder ? 0.65 : 0.3,
      }}
    >
      <div
        className="leaf-shadows-drift h-full w-full"
        style={{
          animation: reducedMotion
            ? "none"
            : "leaf-shadows-drift 30s ease-in-out infinite alternate",
          animationPlayState: isRunning ? "running" : "paused",
          willChange: isRunning ? "transform" : undefined,
        }}
      >
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="block h-full w-full"
          style={{ overflow: "visible" }}
        >
          <defs>
            <filter
              id={filterId}
              filterUnits="userSpaceOnUse"
              x="-120"
              y="-120"
              width="1840"
              height="1140"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation={isUnder ? "9" : "10"} />
            </filter>
          </defs>

          <g fill="rgb(8, 45, 22)" filter={`url(#${filterId})`}>
            {LEAF_CLUSTERS.map((cluster) => (
              <path
                key={cluster.id}
                d={cluster.d}
                opacity={cluster.opacity}
                data-cluster={cluster.id}
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}

export default LeafShadows;
