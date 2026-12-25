import type { Metadata } from "next";
import Link from "next/link";
import { socials } from "@/data/site";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How this portfolio handles anonymous cookies, local browser storage, and cookieless analytics.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F2] px-6 py-16 text-[#14110F] sm:py-24">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#14110F]/70 transition-colors hover:text-[#FF6A13]"
          >
            <span aria-hidden="true">←</span>
            <span>Back to home</span>
          </Link>
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#14110F] font-sans text-base font-extrabold tracking-tight text-[#FAF7F2]"
          >
            M<span className="text-[#FF6A13]">.</span>
          </span>
        </div>

        <article className="rounded-3xl border border-[#14110F]/12 bg-[#fefdfd] p-8 shadow-sm sm:p-12">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FF6A13]">
            Privacy Notice
          </p>
          <h1 className="mt-2 font-display text-5xl leading-none tracking-tight sm:text-6xl">
            Privacy<span className="text-[#FF6A13]">.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#14110F]/75">
            This portfolio is built to stay lightweight and respectful of your
            privacy. It does not run ads, sell data, or build cross-site user
            profiles.
          </p>

          <div className="mt-8 space-y-8 border-t border-[#14110F]/10 pt-8 text-base leading-relaxed text-[#14110F]/80">
            <section aria-labelledby="privacy-cookie">
              <h2
                id="privacy-cookie"
                className="font-sans text-lg font-semibold text-[#14110F]"
              >
                One anonymous functional cookie
              </h2>
              <p className="mt-2">
                When you interact with Passport stamps in the story book, the
                site sets a single anonymous cookie (
                <code className="rounded bg-[#FAF7F2] px-1.5 py-0.5 font-mono text-sm text-[#14110F]">
                  lp_vid
                </code>
                ) containing a random identifier. It is used solely to remember
                which stamps you toggled across visits (for up to one year) and
                is not linked to your name, email address, or any third-party
                service. Your browser also stores visited chapters and stamp
                state in local storage for instant display.
              </p>
            </section>

            <section aria-labelledby="privacy-analytics">
              <h2
                id="privacy-analytics"
                className="font-sans text-lg font-semibold text-[#14110F]"
              >
                Cookieless aggregated analytics
              </h2>
              <p className="mt-2">
                This site uses Vercel Analytics and Vercel Speed Insights to
                measure aggregated page view counts and basic page performance
                metrics. There are no advertising trackers or cross-site
                tracking cookies.
              </p>
            </section>

            <section aria-labelledby="privacy-contact-data">
              <h2
                id="privacy-contact-data"
                className="font-sans text-lg font-semibold text-[#14110F]"
              >
                Messages you send
              </h2>
              <p className="mt-2">
                If you reach out via the contact option or email, your message
                and contact address are used only to respond to your inquiry.
              </p>
            </section>

            <section aria-labelledby="privacy-choices">
              <h2
                id="privacy-choices"
                className="font-sans text-lg font-semibold text-[#14110F]"
              >
                Your choices &amp; contact
              </h2>
              <p className="mt-2">
                You can clear the functional cookie and local storage anytime in
                your browser settings. If you have questions about privacy on
                this site, contact Mohit Fegade at{" "}
                <a
                  href={socials.email}
                  className="font-medium text-[#14110F] underline decoration-[#FF6A13] decoration-2 underline-offset-4 transition-colors hover:text-[#FF6A13]"
                >
                  mohitfegadeofficial@gmail.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-[#14110F]/10 pt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-[#14110F] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#FF6A13]"
            >
              Return home
            </Link>
            <Link
              href="/#projects"
              className="inline-flex items-center justify-center rounded-full border border-[#14110F]/20 px-5 py-2.5 text-sm font-medium text-[#14110F] transition-colors hover:border-[#14110F]"
            >
              View projects
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
