import Button from "../button/Button";
import { DiscordLogoIcon, GithubLogoIcon } from "@phosphor-icons/react";
import { INVITE_URL } from "../../configs/data";

export default function Actor() {
  return (
    <section className="mx-auto grid h-[calc(100svh-var(--nav-height))] max-h-[860px] min-h-[480px] w-full max-w-[1040px] grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-stretch gap-x-[clamp(24px,5vw,72px)] px-6 [--nav-height:88px] max-[769px]:relative max-[769px]:block max-[769px]:min-h-[540px] max-[769px]:max-w-[480px] max-[769px]:px-0 max-[769px]:overflow-x-clip">
      <div className="flex min-h-0 items-end justify-center pt-4 pb-27 max-[769px]:absolute max-[769px]:inset-0 max-[769px]:p-0">
        <img
          src="/assets/Kaede.png"
          alt="Actor avatar"
          width={552}
          height={886}
          className="block h-full w-full object-contain object-bottom max-[769px]:absolute max-[769px]:bottom-[50px] max-[769px]:left-0 max-[769px]:h-[88%] max-[769px]:w-auto max-[769px]:max-w-none max-[769px]:-translate-x-[26%]"
        />
      </div>

      <div className="flex flex-col items-start justify-center gap-5 pb-(--nav-height) max-[769px]:absolute max-[769px]:inset-0 max-[769px]:z-10 max-[769px]:items-end max-[769px]:justify-start max-[769px]:gap-3 max-[769px]:px-3 max-[769px]:pt-0 max-[769px]:pb-0">
        <h1 className="max-w-[18ch] font-(family-name:--font-hand) text-[clamp(2.75rem,6vw,4.5rem)] font-normal leading-[1.05] text-(--color-text-primary) max-[769px]:w-full max-[769px]:max-w-none max-[769px]:-translate-y-[50px] max-[769px]:text-right max-[769px]:text-[2.5rem]">
          A Sweet Bot with Serious Purpose
        </h1>
        <p className="max-w-[46ch] rounded-[20px] rounded-tl-[4px] bg-(--color-accent-light) px-5 py-4 text-[clamp(1rem,1.3vw,1.125rem)] leading-[1.6] text-(--color-text-primary) max-[769px]:mt-8 max-[769px]:w-[58%] max-[769px]:translate-x-[20px] max-[769px]:-translate-y-[30px] max-[769px]:px-4 max-[769px]:text-left max-[769px]:text-[0.875rem]">
          From Moderation to Staff Management, Leveling, and Ticketing, the
          essential features your server needs, thoughtfully built, effortlessly
          configured, and completely open source.
        </p>
        <div className="mt-2 flex flex-wrap gap-3 max-[769px]:mt-1 max-[769px]:w-[58%] max-[769px]:flex-col max-[769px]:[&>*>*]:h-[38px]! max-[769px]:[&>*>*]:w-[80%]! max-[769px]:[&>*>*]:justify-center max-[769px]:[&>*>*]:text-[0.95rem]!">
          <div className="max-[769px]:translate-x-[13px]">
            <Button
              variant="primary"
              icon={<DiscordLogoIcon />}
              href={INVITE_URL}
            >
              Add to Discord
            </Button>
          </div>
          <div className="max-[769px]:translate-x-[32px]">
            <Button
              variant="secondary"
              href="https://github.com/varshree/LilyBot"
              icon={<GithubLogoIcon />}
            >
              Source Code
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
