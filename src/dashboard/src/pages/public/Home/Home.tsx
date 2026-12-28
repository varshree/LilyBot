import {
  LifebuoyIcon,
  ShieldIcon,
  TrendUpIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import Actor from "../../../components/actor/Actor";
import { FeatureCard } from "../../../components/features/FeatureCard";
import ModuleShowcase from "../../../components/showcase/ModuleShowcase";
import styles from "./Home.module.css";

export default function Home() {
  return (
    <>
      <section id="home" className={styles.section}>
        <Actor />
      </section>
      <section id="modules" className={styles.section}>
        <ModuleShowcase />
      </section>
      <section id="features" className={styles.section}>
        <h1
          style={{
            textAlign: "center",
            fontSize: "48px",
            fontFamily: "var(--font-hand)",
            fontWeight: 400,
          }}
        >
          Features
        </h1>
        <main className={styles.page}>
          <FeatureCard
            tag="Moderation"
            icon={<ShieldIcon size={18} aria-hidden="true" />}
            title="Essential part of your server, simplified"
            description={[
              "Warn, mute, ban, quarantine, and manage users with ease.",
              "Track cases, evidence, moderator activity, and moderation history.",
            ]}
            documentationHref="/docs/moderation"
            documentationLabel="Commands"
            images={[
              {
                image: "/assets/Case_List.png",
                label: "Case List",
              },
              {
                image: "/assets/Case_Details.png",
                label: "Case Details",
              },
            ]}
          />

          <FeatureCard
            reverse
            tag="Staff management"
            icon={<UsersIcon size={18} aria-hidden="true" />}
            title="Your whole team, on one page"
            description={[
              "Manage your staff team, ranks, infractions, and leave requests.",
              "Keep staff profiles, quotas, responsibilities, and coverage organized.",
            ]}
            images={[
              {
                image: "/assets/Staff_Data.png",
                label: "Staff Data",
              },
              {
                image: "/assets/Staff_Ranks.png",
                label: "Staff Ranks",
              },
              {
                image: "/assets/Staff_Violations.png",
                label: "Staff Violations",
              },
            ]}
          />
          <FeatureCard
            tag="Ticketing"
            icon={<LifebuoyIcon size={18} aria-hidden="true" />}
            title="Support that never gets lost in chat"
            description={[
              "Handle member support through an organized ticket system.",
              "Keep conversations, staff actions, and ticket records easy to manage.",
            ]}
            images={[
              {
                image: "/assets/Ticket_Modal.png",
                label: "Ticket Modal",
              },
            ]}
          />
          <FeatureCard
            reverse
            tag="Leveling and economy"
            icon={<TrendUpIcon size={18} aria-hidden="true" />}
            title="Give members a reason to come back"
            description={[
              "Reward members for their activity with levels, progression, and rewards.",
              "Build an engaging server experience with an integrated economy system.",
            ]}
            images={[
              {
                image: "/assets/Level_Card.png",
                label: "Level Card",
              },
            ]}
          />
        </main>
      </section>
    </>
  );
}
