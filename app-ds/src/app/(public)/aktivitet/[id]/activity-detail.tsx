"use client"

import Link from "next/link"

import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  Button,
} from "rk-designsystem"
import { Heading, Paragraph } from "@digdir/designsystemet-react"
import { ClockIcon, LocationPinIcon } from "@navikt/aksel-icons"

import type { ActivityDetail } from "@/lib/branches"
import type { CategoryContent } from "@/lib/category-content"
import { imageFor } from "@/lib/category-images"

import styles from "./page.module.css"

type Props = {
  activity: ActivityDetail
  content: CategoryContent
}

export function ActivityDetailView({ activity, content }: Props) {
  const title = content.displayTitle ?? activity.globalActivityName

  const skjemaHref = `/aktivitet/${encodeURIComponent(activity.id)}/registrer`

  const lederContact = activity.contacts[0] ?? null

  const locationLine = [activity.neighborhood, activity.municipality, activity.county]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(", ")

  const hasContactBlock =
    !!lederContact || !!activity.branchEmail || !!activity.branchPhone

  return (
    <main className={styles.main}>
      <div className={styles.breadcrumbStrip}>
        <nav aria-label="Brødsmuler" className={styles.breadcrumbs}>
          <Breadcrumbs data-color="neutral">
            <BreadcrumbsList>
              <BreadcrumbsItem>
                <BreadcrumbsLink asChild>
                  <Link href="/">Hjem</Link>
                </BreadcrumbsLink>
              </BreadcrumbsItem>
              <BreadcrumbsItem>
                <BreadcrumbsLink aria-current="page">Aktivitet</BreadcrumbsLink>
              </BreadcrumbsItem>
            </BreadcrumbsList>
          </Breadcrumbs>
        </nav>
        <div className={styles.beigeNotch} aria-hidden />
      </div>

      <div className={styles.contentBox}>
          <section className={styles.hero} aria-labelledby="activity-title">
            <div className={styles.heroBody}>
              <Heading level={1} data-size="lg" id="activity-title" className={styles.title}>
                {title}
              </Heading>
              {content.description.map((p, i) => (
                <Paragraph key={i} data-size="md" className={styles.descriptionParagraph}>
                  {p}
                </Paragraph>
              ))}
            </div>

            <div className={styles.heroMedia}>
              <div
                className={styles.photo}
                role="img"
                aria-label=""
                style={{
                  backgroundImage: `url(${imageFor(activity.globalActivityName)})`,
                }}
              />
              {content.quote ? (
                <Paragraph
                  asChild
                  className={styles.quote}
                  data-size="lg"
                  data-weight="medium"
                >
                  <blockquote>“{content.quote}”</blockquote>
                </Paragraph>
              ) : null}
            </div>
          </section>

          <div className={styles.ctaRow}>
            <Button asChild>
              <Link href={skjemaHref}>Meld deg inn ›</Link>
            </Button>
          </div>

          <section className={styles.infoBlock} aria-labelledby="fits-for-you">
            <Heading level={2} data-size="xs" id="fits-for-you" className={styles.infoHeading}>
              Passer for deg som:
            </Heading>
            <ul className={styles.bulletList}>
              {content.fitsForYou.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>

          <section className={styles.infoBlock} aria-labelledby="requirements">
            <Heading level={2} data-size="xs" id="requirements" className={styles.infoHeading}>
              {content.requirementsLabel}
            </Heading>
            <ul className={styles.bulletList}>
              {content.requirements.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>

          <section className={styles.infoBlock} aria-labelledby="when-where">
            <Heading level={2} data-size="xs" id="when-where" className={styles.infoHeading}>
              Når og hvor?
            </Heading>
            <ul className={styles.metaList}>
              {locationLine ? (
                <li className={styles.metaRow}>
                  <LocationPinIcon aria-hidden fontSize="1.25rem" />
                  <span>{locationLine}</span>
                </li>
              ) : null}
              <li className={styles.metaRow}>
                <ClockIcon aria-hidden fontSize="1.25rem" />
                <span>Fleksibel tid — avtales med lokalforeningen</span>
              </li>
            </ul>
          </section>

        {hasContactBlock ? (
          <section className={styles.contact} aria-label="Kontaktinformasjon">
            {lederContact ? (
              <>
                <p className={styles.contactName}>{lederContact.fullName}</p>
                <p className={styles.contactRole}>
                  {lederContact.role}, {activity.branchName}
                </p>
              </>
            ) : (
              <p className={styles.contactName}>{activity.branchName}</p>
            )}
            {(lederContact?.email || activity.branchEmail) ? (
              <p className={styles.contactLine}>
                E-post:{" "}
                <a href={`mailto:${lederContact?.email ?? activity.branchEmail}`}>
                  {lederContact?.email ?? activity.branchEmail}
                </a>
              </p>
            ) : null}
            {activity.branchPhone ? (
              <p className={styles.contactLine}>Telefon: {activity.branchPhone}</p>
            ) : null}
          </section>
        ) : null}
      </div>
    </main>
  )
}
