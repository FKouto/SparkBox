import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export default async function Page() {
  const cookieStore = await cookies()
  const apiKey = cookieStore.get("torbox_api_key")?.value

  if (apiKey) {
    redirect("/dashboard")
  } else {
    redirect("/login")
  }
}
