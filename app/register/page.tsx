import { cookies } from "next/headers"
import { parseCfLang } from "@/lib/cf-locale"
import RegisterClient from "./register-client"

export default async function RegisterPage() {
  const cookieStore = await cookies()
  const initialLang = parseCfLang(cookieStore.get("cf_lang")?.value) || "en"
  return <RegisterClient initialLang={initialLang} />
}
