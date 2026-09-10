import type { CfLang } from "@/lib/cf-locale"

export type AuthCopy = {
  back: string
  back_short: string
  lg_eyebrow: string
  lg_h1: string
  lg_sub: string
  lg_title: string
  lg_intro: string
  lg_email: string
  lg_pass: string
  lg_show: string
  lg_hide: string
  lg_remember: string
  lg_forgot: string
  lg_submit: string
  lg_working: string
  lg_new: string
  lg_secure: string
  lg_help: string
  lg_help2: string
  lg_err_creds: string
  lg_err_server: string
  lg_ok_reset: string
  su_eyebrow: string
  su_h1: string
  su_sub: string
  su_b1: string
  su_b2: string
  su_b3: string
  su_title: string
  su_intro: string
  su_first: string
  su_last: string
  su_email: string
  su_company: string
  su_addr: string
  su_addr_hint: string
  su_submit: string
  su_working: string
  su_have: string
  su_signin: string
  su_cta: string
  su_ok_t: string
  su_ok_p_before: string
  su_ok_p_after: string
  su_step1: string
  su_step2: string
  su_step3: string
  su_go_login: string
  su_another: string
  su_spam: string
  su_err_dupe: string
  su_err_server: string
  su_mb3: string
  checking_auth: string
}

const en: AuthCopy = {
  back: "← Back to Central Fleet",
  back_short: "← Back",
  lg_eyebrow: "Customer portal",
  lg_h1: "Welcome back.",
  lg_sub:
    "Access your quotes, active transports, documents and account information from the Central Fleet customer portal.",
  lg_title: "Customer Login",
  lg_intro: "Sign in to your Central Fleet portal account.",
  lg_email: "Email address",
  lg_pass: "Password",
  lg_show: "Show",
  lg_hide: "Hide",
  lg_remember: "Keep me signed in",
  lg_forgot: "Forgot password?",
  lg_submit: "Log In",
  lg_working: "Signing you in…",
  lg_new: "New to Central Fleet?",
  lg_secure: "Secure customer portal",
  lg_help: "Portal access is provided to Central Fleet customers.",
  lg_help2: "Need access to your account?",
  lg_err_creds: "We couldn’t sign you in with those credentials. Check your email and password and try again.",
  lg_err_server: "We’re having trouble reaching the portal right now. Try again in a moment, or call us.",
  lg_ok_reset: "Password updated successfully! You can now log in with your new password.",
  su_eyebrow: "New customer",
  su_h1: "Create your Central Fleet account.",
  su_sub: "Book vehicle transports, request quotes and keep every shipment organized in one place.",
  su_b1: "Request and manage transports",
  su_b2: "Track active shipments",
  su_b3: "Keep quotes, vehicles and deliveries organized",
  su_title: "Create your account",
  su_intro: "Takes less than a minute. We’ll email you a secure link to set your password.",
  su_first: "First name",
  su_last: "Last name",
  su_email: "Email address",
  su_company: "Company / dealership name",
  su_addr: "Business address",
  su_addr_hint: "Start typing and pick your address from the list.",
  su_submit: "Create account",
  su_working: "Creating your account…",
  su_have: "Already have an account?",
  su_signin: "Sign in",
  su_cta: "Create account",
  su_ok_t: "Check your email",
  su_ok_p_before: "We’ve sent a secure link to",
  su_ok_p_after: "to verify your account and create your password.",
  su_step1: "Open the email from Central Fleet",
  su_step2: "Create your password",
  su_step3: "Sign in to your customer portal",
  su_go_login: "Go to Login",
  su_another: "Register another",
  su_spam: "Nothing after a few minutes? Check your junk folder, or call (514) 556-3597.",
  su_err_dupe:
    "There is already an account for that email address. Try signing in, or use the password reset link.",
  su_err_server: "We couldn’t create the account just now. Try again in a moment, or call the office.",
  su_mb3: "Keep quotes organized",
  checking_auth: "Checking your authentication status",
}

const fr: AuthCopy = {
  back: "← Retour à Central Fleet",
  back_short: "← Retour",
  lg_eyebrow: "Portail client",
  lg_h1: "Bon retour.",
  lg_sub:
    "Accédez à vos soumissions, à vos transports en cours, à vos documents et aux renseignements de votre compte à partir du portail client Central Fleet.",
  lg_title: "Connexion client",
  lg_intro: "Connectez-vous à votre compte du portail Central Fleet.",
  lg_email: "Adresse courriel",
  lg_pass: "Mot de passe",
  lg_show: "Afficher",
  lg_hide: "Masquer",
  lg_remember: "Rester connecté",
  lg_forgot: "Mot de passe oublié?",
  lg_submit: "Se connecter",
  lg_working: "Connexion en cours…",
  lg_new: "Nouveau chez Central Fleet?",
  lg_secure: "Portail client sécurisé",
  lg_help: "L’accès au portail est réservé aux clients de Central Fleet.",
  lg_help2: "Besoin d’un accès à votre compte?",
  lg_err_creds:
    "Nous n’avons pas pu vous connecter avec ces informations. Vérifiez votre courriel et votre mot de passe, puis réessayez.",
  lg_err_server:
    "Nous n’arrivons pas à joindre le portail pour le moment. Réessayez dans un instant ou appelez-nous.",
  lg_ok_reset: "Mot de passe mis à jour. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.",
  su_eyebrow: "Nouveau client",
  su_h1: "Créez votre compte Central Fleet.",
  su_sub: "Réservez vos transports, demandez des soumissions et gardez chaque expédition en ordre au même endroit.",
  su_b1: "Demandez et gérez vos transports",
  su_b2: "Suivez vos expéditions en cours",
  su_b3: "Gardez soumissions, véhicules et livraisons en ordre",
  su_title: "Créez votre compte",
  su_intro: "Moins d’une minute. Nous vous enverrons un lien sécurisé par courriel pour choisir votre mot de passe.",
  su_first: "Prénom",
  su_last: "Nom",
  su_email: "Adresse courriel",
  su_company: "Entreprise / concession",
  su_addr: "Adresse d’affaires",
  su_addr_hint: "Commencez à taper et choisissez votre adresse dans la liste.",
  su_submit: "Créer un compte",
  su_working: "Création du compte…",
  su_have: "Vous avez déjà un compte?",
  su_signin: "Connectez-vous",
  su_cta: "Créer un compte",
  su_ok_t: "Vérifiez vos courriels",
  su_ok_p_before: "Nous avons envoyé un lien sécurisé à",
  su_ok_p_after: "pour vérifier votre compte et créer votre mot de passe.",
  su_step1: "Ouvrez le courriel de Central Fleet",
  su_step2: "Créez votre mot de passe",
  su_step3: "Connectez-vous à votre portail client",
  su_go_login: "Aller à la connexion",
  su_another: "Inscrire un autre compte",
  su_spam: "Rien après quelques minutes? Vérifiez vos indésirables ou appelez le (514) 556-3597.",
  su_err_dupe:
    "Un compte existe déjà pour cette adresse courriel. Connectez-vous ou utilisez le lien de réinitialisation.",
  su_err_server: "Nous n’avons pas pu créer le compte pour le moment. Réessayez dans un instant ou appelez le bureau.",
  su_mb3: "Gardez vos soumissions en ordre",
  checking_auth: "Vérification de votre session",
}

const dictionaries: Record<CfLang, AuthCopy> = { en, fr }

export function getAuthCopy(lang: CfLang): AuthCopy {
  return dictionaries[lang] || en
}
