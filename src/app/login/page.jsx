"use client";
import { useRouter } from "next/navigation";
import CustomerLoginForm from "../../components/CustomerLoginForm";

export default function LoginPage() {
  const router = useRouter();
  function returnAfterLogin() {
    const next = new URLSearchParams(window.location.search).get("next");
    const local = next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\");
    router.replace(local ? next : "/");
  }
  return <main className="mx-auto max-w-md px-6 pt-28 pb-16">
    <h1 className="mb-6 font-heading text-3xl font-bold text-ink">Connexion</h1>
    <CustomerLoginForm onLogin={returnAfterLogin} />
  </main>;
}
