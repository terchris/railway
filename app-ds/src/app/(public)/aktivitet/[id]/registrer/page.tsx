import { notFound } from "next/navigation"

import { getActivityDetail } from "@/lib/branches"

import { RegistrationView } from "./registration-view"

export default async function RegistrationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const activity = getActivityDetail(id)
  if (!activity) notFound()

  return <RegistrationView activity={activity} />
}
