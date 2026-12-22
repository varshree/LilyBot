import Button from "../button/Button";
import styles from "./Actor.module.css";
import { FaDiscord, FaGithub } from "react-icons/fa6";

import { INVITE_URL } from "../../configs/data";

export default function Actor() {
  return (
    <section className={styles.card}>
      <div className={styles.avatarWrapper}>
        <img
          src="/assets/Kaede.png"
          alt="Actor avatar"
          width={552}
          height={886}
          className={styles.avatar}
        />
      </div>

      <div className={styles.content}>
        <h1 className={styles.oneLiner}>A SIMPLE YET ADVANCED DISCORD BOT</h1>

        <p className={styles.description}>
          From moderation and management to leveling systems and ticketing, this
          bot brings everything simple to set up, fully open sourced!
        </p>

        <div className={styles.actions}>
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
