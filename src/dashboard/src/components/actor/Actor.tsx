import Button from "../button/Button";
import { FaDiscord, FaGithub } from "react-icons/fa6";
import { INVITE_URL } from "../../configs/data";

export default function Actor() {
  return (
    <section className="mx-auto grid h-[calc(100svh-var(--nav-height))] max-h-[860px] min-h-[480px] w-full max-w-[1040px] grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-stretch gap-x-[clamp(24px,5vw,72px)] px-6 [--nav-height:88px] max-[769px]:h-auto max-[769px]:max-h-none max-[769px]:min-h-[calc(100svh-var(--nav-height))] max-[769px]:grid-cols-[minmax(0,1fr)] max-[769px]:content-center max-[769px]:gap-y-6 max-[769px]:px-5 max-[769px]:pt-4 max-[769px]:pb-8 max-[769px]:text-center">
      <div className="flex min-h-0 items-end justify-center pt-4 pb-27 max-[769px]:h-[42svh] max-[769px]:pt-0">
        <img
          src="/assets/Kaede.png"
          alt="Actor avatar"
          width={552}
          height={886}
          className="block h-full w-full object-contain object-bottom"
        />
      </div>

      <div className="flex flex-col items-start justify-center gap-5 pb-(--nav-height) max-[769px]:items-center max-[769px]:gap-4 max-[769px]:pb-0">
        <h1 className="max-w-[18ch] font-(family-name:--font-hand) text-[clamp(2.75rem,6vw,4.5rem)] font-normal leading-[1.05] text-(--color-text-primary)">
          A SIMPLE YET ADVANCED DISCORD BOT
        </h1>
        <p className="max-w-[46ch] text-[clamp(1rem,1.3vw,1.125rem)] leading-[1.6] text-(--color-text-secondary)">
          From moderation and management to leveling systems and ticketing, this
          bot brings everything simple to set up, fully open sourced!
        </p>
        <div className="mt-2 flex flex-wrap gap-3 max-[769px]:justify-center">
          <Button variant="primary" icon={<FaDiscord />} href={INVITE_URL}>
            Add to Discord
          </Button>
          <Button
            variant="secondary"
            href="https://github.com/varshree/LilyBot"
            icon={<FaGithub />}
          >
            Source Code
          </Button>
        </div>
      </div>
    </section>
  );
}
