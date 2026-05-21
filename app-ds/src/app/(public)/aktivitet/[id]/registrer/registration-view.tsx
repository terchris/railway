"use client"

import Link from "next/link"
import { useState } from "react"

import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  Button,
  Textfield,
} from "rk-designsystem"
import { Heading, Paragraph } from "@digdir/designsystemet-react"

import type { ActivityDetail } from "@/lib/branches"

import styles from "./page.module.css"

type Props = {
  activity: ActivityDetail
}

export function RegistrationView({ activity }: Props) {
  const [navn, setNavn] = useState("")
  const [etternavn, setEtternavn] = useState("")
  const [epost, setEpost] = useState("")

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    /** Form completion → wizard handoff. Browser native form validation runs
     * first (required fields, type=email), so we only reach here when all
     * three fields are filled in. */
    window.location.href = "https://mrk-demo-liart.vercel.app/"
  }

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
                <BreadcrumbsLink asChild>
                  <Link href={`/aktivitet/${encodeURIComponent(activity.id)}`}>
                    Aktivitet
                  </Link>
                </BreadcrumbsLink>
              </BreadcrumbsItem>
              <BreadcrumbsItem>
                <BreadcrumbsLink aria-current="page">Registrer deg</BreadcrumbsLink>
              </BreadcrumbsItem>
            </BreadcrumbsList>
          </Breadcrumbs>
        </nav>
        <div className={styles.beigeNotch} aria-hidden />
      </div>

      <div className={styles.contentBox}>
        <form className={styles.form} onSubmit={onSubmit}>
          <div className={styles.intro}>
            <Heading level={1} data-size="lg" className={styles.title}>
              Registrer deg
            </Heading>
            <Paragraph data-size="md" className={styles.paragraph}>
              Neste steg er å registrere deg i vårt system Mitt Røde Kors. Her
              følger vi deg videre gjennom prosessen for å bli frivillig i Røde
              Kors, og etter et introduksjonskurs kan du delta i aktiviteter.
            </Paragraph>
            <Paragraph data-size="md" className={styles.steps}>
              Registrer deg → Introduksjonskurs → Start som frivillig
            </Paragraph>
          </div>

          <div className={styles.fields}>
            <Textfield
              label="Navn"
              required
              value={navn}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNavn(e.target.value)}
              placeholder="Navn"
            />
            <Textfield
              label="Etternavn"
              required
              value={etternavn}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEtternavn(e.target.value)}
              placeholder="Etternavn"
            />
            <Textfield
              label="Epost"
              required
              type="email"
              value={epost}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEpost(e.target.value)}
              placeholder="Epost"
            />
          </div>

          <div className={styles.submitRow}>
            <Button type="submit">Sign up ›</Button>
          </div>
        </form>
      </div>
    </main>
  )
}
