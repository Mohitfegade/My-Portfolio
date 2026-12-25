/** @type {import("next").NextConfig["images"]} */
const imagesConfig = {
  formats: ["image/avif", "image/webp"],
  deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920],
  minimumCacheTTL: 2678400,
  dangerouslyAllowSVG: true,
  contentDispositionType: "attachment",
  contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  remotePatterns: [
    { protocol: "https", hostname: "i.ytimg.com" },
    { protocol: "https", hostname: "yt3.ggpht.com" },
    { protocol: "https", hostname: "yt3.googleusercontent.com" },
    { protocol: "https", hostname: "avatars.githubusercontent.com" },
    { protocol: "https", hostname: "assets.leetcode.com" },
    { protocol: "https", hostname: "leetcode.com" },
  ],
};

module.exports = imagesConfig;
