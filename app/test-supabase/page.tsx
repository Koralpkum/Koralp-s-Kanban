import { createClient } from "@/lib/supabase/server";

export default async function TestSupabasePage() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen bg-slate-950 p-8 text-white">
      <h1 className="text-3xl font-bold">Supabase Test</h1>

      <pre className="mt-6 rounded-lg bg-slate-900 p-4 text-sm text-slate-300">
        {JSON.stringify({ user: data.user, error: error?.message }, null, 2)}
      </pre>
    </main>
  );
}