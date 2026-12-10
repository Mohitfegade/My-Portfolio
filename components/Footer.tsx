import { enabledNavLinks } from "@/data/navLinks";
import FooterBottom, { FooterRule } from "./FooterBottom";
import FooterColumns from "./FooterColumns";
import FooterTop from "./FooterTop";
import FooterWordmark from "./FooterWordmark";

const FOOTER_SITE_LINKS = enabledNavLinks.map((item) => ({
  label: item.label,
  href: item.href,
}));

export function Footer() {
  return (
    <footer
      id="footer"
      className="mx-3 scroll-mt-24 rounded-t-[32px] bg-[#14110F] text-[#FFFDF8]"
    >
      <div className="mx-auto w-full max-w-[1280px] px-6 pt-16 pb-10">
        <div className="grid grid-cols-1 gap-12 pb-12 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="lg:col-span-7">
            <FooterTop />
          </div>
          <div className="lg:col-span-5">
            <FooterColumns siteLinks={FOOTER_SITE_LINKS} />
          </div>
        </div>

        <FooterRule />
        <FooterWordmark />
        <FooterRule />

        <FooterBottom />
      </div>
    </footer>
  );
}

export default Footer;
