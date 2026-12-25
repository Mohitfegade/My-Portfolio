import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanSocialUrl } from "../lib/url/cleanSocial.ts";

describe("cleanSocialUrl", () => {
  it("strips Instagram igsh and igshid params", () => {
    assert.equal(
      cleanSocialUrl(
        "https://www.instagram.com/mohitfegadeofficial/?igsh=NjFxYnl0eWdmMXpr",
      ),
      "https://www.instagram.com/mohitfegadeofficial/",
    );
    assert.equal(
      cleanSocialUrl(
        "https://www.instagram.com/mohitfegadeofficial/?igshid=abc123",
      ),
      "https://www.instagram.com/mohitfegadeofficial/",
    );
  });

  it("strips utm_* tracking params while preserving non-tracking params", () => {
    assert.equal(
      cleanSocialUrl(
        "https://www.linkedin.com/in/mohitfegade777/?utm_source=share&utm_medium=ios&utm_campaign=profile&tab=posts",
      ),
      "https://www.linkedin.com/in/mohitfegade777/?tab=posts",
    );
  });

  it("strips YouTube si and feature params", () => {
    assert.equal(
      cleanSocialUrl(
        "https://www.youtube.com/@mohitfegadeofficial?si=xyz987&feature=shared",
      ),
      "https://www.youtube.com/@mohitfegadeofficial",
    );
  });

  it("strips fbclid and gclid params", () => {
    assert.equal(
      cleanSocialUrl("https://github.com/Mohitfegade?fbclid=123&gclid=456"),
      "https://github.com/Mohitfegade",
    );
  });

  it("unwraps youtube.com/redirect links and strips tracking params from target", () => {
    const redirected =
      "https://www.youtube.com/redirect?event=channel_description&redir_token=ABC&q=https%3A%2F%2Fwww.instagram.com%2Fmohitfegadeofficial%2F%3Figsh%3DNjFxYnl0eWdmMXpr";
    assert.equal(
      cleanSocialUrl(redirected),
      "https://www.instagram.com/mohitfegadeofficial/",
    );
  });

  it('returns "TODO" unchanged', () => {
    assert.equal(cleanSocialUrl("TODO"), "TODO");
  });

  it("leaves already-clean URLs and mailto links unchanged", () => {
    const cleanLinks = [
      "https://www.linkedin.com/in/mohitfegade777/",
      "https://www.instagram.com/mohitfegadeofficial/",
      "https://www.youtube.com/@mohitfegadeofficial",
      "https://github.com/Mohitfegade",
      "mailto:mohitfegadeofficial@gmail.com",
    ];
    for (const url of cleanLinks) {
      assert.equal(cleanSocialUrl(url), url);
    }
  });
});
