import styles from "./Policy.module.css";

export default function Policies() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <h1 className={styles.title}>Privacy Policy — Lily</h1>
        <p className={styles.updated}>Last updated: June 2026</p>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>What is Lily?</h2>
          <p className={styles.paragraph}>
            Lily is a multipurpose Discord bot built to help servers with
            moderation, utility commands, ticket handling, and staff management.
            This policy explains what data Lily collects, why it needs it, and
            how it&apos;s handled. It&apos;s written to be straightforward — no
            legal jargon you need a lawyer to decode.
          </p>
          <p className={styles.paragraph}>
            By adding Lily to your server, you&apos;re agreeing to what&apos;s
            described below.
          </p>
        </section>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>What data we collect</h2>
          <p className={styles.paragraph}>
            Lily only collects what it actually needs to function. Nothing more.
          </p>

          <h3 className={styles.subTitle}>Discord account information</h3>
          <ul className={styles.list}>
            <li>User ID (your unique Discord identifier)</li>
            <li>Username</li>
            <li>Avatar URL</li>
          </ul>

          <h3 className={styles.subTitle}>Server information</h3>
          <ul className={styles.list}>
            <li>
              Server ID (so Lily knows which server it&apos;s operating in)
            </li>
            <li>
              Channel IDs (used to configure features like moderation logging)
            </li>
          </ul>

          <h3 className={styles.subTitle}>
            Stored data <em>(only when the relevant feature is enabled)</em>
          </h3>
          <ul className={styles.list}>
            <li>
              Server configuration settings — things like roles, prefixes, and
              feature toggles
            </li>
            <li>
              Moderation logs — warnings, bans, mutes, and similar actions
            </li>
            <li>Ticket and support system data</li>
          </ul>

          <h3 className={styles.subTitle}>Staff Management System</h3>
          <p className={styles.paragraph}>
            To support staff management within your server, we collect and store
            the following data:
          </p>
          <ul className={styles.list}>
            <li>
              <strong>Staff Records</strong> — When a staff member is added to
              the system, we record the date they joined. Timezones may also be
              stored, though this is entirely optional.
            </li>
            <li>
              <strong>Infractions</strong> — If a staff member is issued an
              infraction, we store the date it was issued, the reason it was
              given, and its expiry date.
            </li>
            <li>
              <strong>Quota Configuration</strong> — Server administrators may
              configure quotas on a per-role basis. This includes the role the
              quota applies to, the type of quota, and the conditions that
              define whether it has been fulfilled.
            </li>
          </ul>

          <h3 className={styles.subTitle}>Leveling System</h3>
          <p className={styles.paragraph}>
            To power the leveling system, we collect and store message activity
            counts. This includes
          </p>
          <ul className={styles.list}>
            <li>
              <strong>daily, weekly, monthly</strong>, and{" "}
              <strong>total</strong> message counts per user.
            </li>
          </ul>
          <p className={styles.paragraph}>
            It is important to note that only the counts themselves are stored —
            the content of your messages is never read, logged, or retained in
            any form.
          </p>

          <h3 className={styles.subTitle}>Ticketing System</h3>
          <p className={styles.paragraph}>
            When a ticket is closed, all messages within it are compiled and
            converted into an HTML transcript, which is then posted directly to
            your{" "}
            <strong>server&apos;s designated ticket transcripts channel</strong>
            . We only store a <strong>reference to that message</strong> — not
            the <strong>transcript content itself</strong> — to allow it to be
            retrieved later if needed.
          </p>
          <p className={styles.paragraph}>
            You retain full control over your ticket transcripts and may delete
            them at any time.
          </p>
        </section>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>How we use it</h2>
          <p className={styles.paragraph}>
            All collected data is used strictly to make Lily work. That means:
          </p>
          <ul className={styles.list}>
            <li>Running commands and features</li>
            <li>Storing server configurations between sessions</li>
            <li>Maintaining moderation and logging history</li>
            <li>Identifying and preventing abuse or misuse</li>
          </ul>
          <p className={styles.paragraph}>
            We don&apos;t sell your data. We don&apos;t rent it. We don&apos;t
            share it with advertisers or any third parties for their benefit.
          </p>
        </section>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Data storage and retention</h2>
          <p className={styles.paragraph}>
            We hold onto data for as long as it&apos;s needed to provide
            Lily&apos;s features. A few specifics worth knowing:
          </p>
          <ul className={styles.list}>
            <li>
              Server owners can request deletion of their server&apos;s data at
              any time
            </li>
            <li>
              Data from servers that have been inactive for an extended period
              may be periodically removed
            </li>
            <li>
              When you remove Lily from a server, data associated with that
              server is eligible for deletion on request
            </li>
          </ul>
        </section>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Data sharing</h2>
          <p className={styles.paragraph}>
            We don&apos;t share your data with outside parties. The only
            exceptions are situations where we&apos;re legally required to — for
            example, to comply with a valid legal order or to meet
            Discord&apos;s own Terms of Service obligations.
          </p>
          <p className={styles.paragraph}>
            That&apos;s it. No analytics partners, no data brokers, nothing like
            that.
          </p>
        </section>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Your rights</h2>
          <p className={styles.paragraph}>
            You have real control over your data. You can:
          </p>
          <ul className={styles.list}>
            <li>
              <strong>Access</strong> — ask us what information we have about
              you or your server
            </li>
            <li>
              <strong>Correct</strong> — request a fix if something we&apos;ve
              stored is wrong or outdated
            </li>
            <li>
              <strong>Delete</strong> — ask us to remove your data entirely
            </li>
            <li>
              <strong>Export</strong> — request your data in a portable format
            </li>
            <li>
              <strong>Restrict</strong> — ask us to limit how your data is
              processed in certain situations
            </li>
            <li>
              <strong>Object</strong> — push back on specific types of data
              processing
            </li>
          </ul>
          <p className={styles.paragraph}>
            Server administrators can also disable individual features that
            store data if they&apos;d prefer Lily not to retain certain
            information at all.
          </p>
          <p className={styles.paragraph}>
            To make any of these requests, reach out through our{" "}
            <a
              className={styles.link}
              href="https://discord.com/invite/K7Ad5JssCg"
              target="_blank"
              rel="noopener noreferrer"
            >
              Support Server
            </a>
            .
          </p>
        </section>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Changes to this policy</h2>
          <p className={styles.paragraph}>
            If this policy changes in a meaningful way, we&apos;ll let you know
            — either through an announcement in the support server or via a bot
            update message. Continuing to use Lily after a policy update means
            you&apos;re okay with the changes.
          </p>
        </section>
      </div>
    </div>
  );
}
