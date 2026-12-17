import { redirect } from "next/navigation"
import { getUser } from "@/lib/getUser"
import { canAccess } from "@/lib/canAccess"
import { PERMISSAO_FEEDBACK } from "@/lib/fields-feedback/modelo"
import FeedbacksFields from "@/components/fields-feedback/FeedbacksFields"
export const dynamic = "force-dynamic"
export default async function FeedbacksPage() {
  const user = await getUser()
  if (!user) redirect("/login")
  if (!["admin", "seintec"].includes(user.role) || !canAccess(user.role as Parameters<typeof canAccess>[0], PERMISSAO_FEEDBACK)) redirect("/fields")
  return <FeedbacksFields />
}
