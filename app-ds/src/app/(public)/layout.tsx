"use client"

import { Footer, Header } from "rk-designsystem"

import styles from "./layout.module.css"

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className={styles.shell}>
      <Header showUser={false} showLogin={false} />
      {children}
      <Footer />
    </div>
  )
}
