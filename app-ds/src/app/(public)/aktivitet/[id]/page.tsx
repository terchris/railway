import { notFound } from "next/navigation"

import { getActivityDetail } from "@/lib/branches"
import { contentFor } from "@/lib/category-content"

import { ActivityDetailView } from "./activity-detail"

export default async function ActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const activity = getActivityDetail(id)
  if (!activity) notFound()

  const content = contentFor(activity.globalActivityName)

  return <ActivityDetailView activity={activity} content={content} />
}
