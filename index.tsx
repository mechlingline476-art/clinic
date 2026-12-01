import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { Activity, LogOut } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { AuthPanel } from "@/components/AuthPanel";
import { BookingForm } from "@/components/BookingForm";
import { MyAppointments } from "@/components/MyAppointments";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "سكموني — حجز كشوفات العلاج الطبيعي" },
      {
        name: "description",
        content: "احجز كشفك في عيادة سكموني للعلاج الطبيعي وتابع حجوزاتك بسهولة",
      },
      { property: "og:title", content: "سكموني — حجز كشوفات العلاج الطبيعي" },
      {
        property: "og:description",
        content: "احجز كشفك في عيادة سكموني للعلاج الطبيعي وتابع حجوزاتك بسهولة",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user ?? null);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        setUser(session?.user ?? null);
        queryClient.invalidateQueries({ queryKey: ["appointments"] });
      } else if (event === "SIGNED_OUT") {
        setUser(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient]);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUser(null);
    toast.success("تم تسجيل الخروج");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/80 bg-card/80 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold leading-tight tracking-tight text-foreground">
                سكموني
              </h1>
              <p className="text-xs text-muted-foreground">عيادة العلاج الطبيعي</p>
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-muted-foreground sm:inline" dir="ltr">
                {user.email}
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" />
                تسجيل الخروج
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {!authReady ? (
          <div className="py-16 text-center text-sm text-muted-foreground">جاري التحميل...</div>
        ) : !user ? (
          <div className="space-y-8">
            <div className="mx-auto max-w-xl space-y-2 text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                تسجيل وحجز كشوفات العلاج الطبيعي
              </h2>
              <p className="text-base text-muted-foreground">
                سجّل دخولك لحجز موعدك في عيادة سكموني ومتابعة جميع حجوزاتك السابقة والقادمة.
              </p>
            </div>
            <AuthPanel />
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6">
              <BookingForm
                userId={user.id}
                onBooked={() => queryClient.invalidateQueries({ queryKey: ["appointments", user.id] })}
              />
            </div>
            <div className="lg:col-span-6">
              <MyAppointments userId={user.id} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
