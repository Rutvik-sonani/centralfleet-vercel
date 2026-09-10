import { cookies } from "next/headers"
import { parseCfLang } from "@/lib/cf-locale"
import LoginClient from "./login-client"

export default async function LoginPage() {
  const cookieStore = await cookies()
  const initialLang = parseCfLang(cookieStore.get("cf_lang")?.value) || "en"
  return <LoginClient initialLang={initialLang} />
}
