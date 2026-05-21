"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  Button,
  Textfield,
} from "rk-designsystem"
import { Heading, Paragraph } from "@digdir/designsystemet-react"
import { XMarkIcon } from "@navikt/aksel-icons"

import type { ActivityDetail } from "@/lib/branches"

import styles from "./page.module.css"

const EXTERNAL_REDIRECT = "https://mrk-demo-liart.vercel.app/"

type Props = {
  activity: ActivityDetail
}

export function RegistrationView({ activity }: Props) {
  const [navn, setNavn] = useState("")
  const [etternavn, setEtternavn] = useState("")
  const [epost, setEpost] = useState("")
  const [showWelcome, setShowWelcome] = useState(false)

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    /** Browser-native form validation runs first (required fields, email
     * type), so we only reach here with all three fields filled. Show the
     * "Velkommen til Mitt Røde Kors" confirmation popup; the actual handoff
     * to the external Mitt Røde Kors system happens when the user closes
     * the popup. */
    setShowWelcome(true)
  }

  const onCloseWelcome = () => {
    setShowWelcome(false)
    window.location.href = EXTERNAL_REDIRECT
  }

  /** Close on Escape so the popup is keyboard-dismissable. */
  useEffect(() => {
    if (!showWelcome) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseWelcome()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showWelcome])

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

      {showWelcome ? (
        <div
          className={styles.modalOverlay}
          onClick={onCloseWelcome}
          aria-hidden
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className={styles.modalClose}
              aria-label="Lukk"
              onClick={onCloseWelcome}
            >
              <XMarkIcon aria-hidden fontSize="1.5rem" />
            </button>
            <Heading
              level={2}
              data-size="lg"
              id="welcome-title"
              className={styles.modalTitle}
            >
              Velkommen til Mitt Røde Kors!
            </Heading>
            <div className={styles.modalBody}>
              <Paragraph data-size="md" className={styles.modalParagraph}>
                Tusen takk for at du ønsker å bli frivillig hos oss ❤️
                <br />
                Vi har nå opprettet en bruker til deg. Brukernavnet ditt blir:
              </Paragraph>
              <Paragraph data-size="md" className={styles.modalUsername}>
                fornavn.etternavn@rodekors.org
              </Paragraph>
              <Paragraph data-size="md" className={styles.modalParagraph}>
                Du vil snart få en e-post med informasjon om hvordan du
                aktiverer kontoen din.
                <br />
                For å komme videre må du registrere deg i Okta, som er
                systemet vi bruker for innlogging.
                <br />
                Følg instruksjonene i e-posten, så er du snart klar til å bruke
                Mitt Røde Kors.
              </Paragraph>
              <Paragraph data-size="md" className={styles.modalOutro}>
                Vi gleder oss til å bli bedre kjent med deg!
              </Paragraph>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
