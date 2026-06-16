import { RegisterForm } from "@/components/auth/register-form";
import Link from "next/link";

export default function RegisterPage() {
  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-2xl mx-auto mb-4 shadow-lg shadow-green-500/20">
            🥗
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
            Create your account
          </h1>
          <p className="text-slate-500 dark:text-zinc-400 mt-1 text-sm">
            Start tracking your nutrition today
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-zinc-900/80 border border-slate-200/60 dark:border-zinc-800/60 rounded-2xl shadow-sm dark:shadow-none backdrop-blur-sm p-6">
          <RegisterForm />
        </div>

        <p className="text-center text-sm text-slate-500 dark:text-zinc-500 mt-5">
          Already have an account?{" "}
          <Link href="/login" className="text-green-600 dark:text-green-400 font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
