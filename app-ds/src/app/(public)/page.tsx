import { getAllActivities } from "@/lib/branches"

import { HeroContent } from "./hero-content"

export default function HeroPage() {
  const activities = getAllActivities()

  return <HeroContent activities={activities} />
}
