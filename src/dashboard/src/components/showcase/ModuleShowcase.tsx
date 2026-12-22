import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import Button from "../button/Button";
import { HEADING, MODULES, SUBHEADING } from "../../configs/modules.data";
import styles from "./ModuleShowcase.module.css";

export default function ModuleShowcase() {
  return (
    <section className={styles.showcase} aria-labelledby="toolkit-title">
      <h2 id="toolkit-title" className={styles.heading}>
        {HEADING}
      </h2>
      <p className={styles.subheading}>{SUBHEADING}</p>

      <ul className={styles.grid}>
        {MODULES.map(({ name, icon: Icon, color, description }) => (
          <li
            key={name}
            className={styles.card}
            style={{ "--tone": color } as CSSProperties}
          >
            <span className={styles.icon}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <h3 className={styles.name}>{name}</h3>
            <p className={styles.description}>{description}</p>
          </li>
        ))}
      </ul>

      <Button variant="secondary" href="/commands">
        See all commands <ArrowRight size={18} aria-hidden="true" />
      </Button>
    </section>
  );
}
