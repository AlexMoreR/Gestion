import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ProfileForm } from "@/components/auth/profile-form";
import { QueryFeedbackToast } from "@/components/ui/query-feedback-toast";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProfilePage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, image: true, email: true, role: true },
  });

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const okMessage = typeof params.ok === "string" ? params.ok : "";
  const errorMessage = typeof params.error === "string" ? params.error : "";

  return (
    <section className="w-full space-y-8 py-3 md:py-5">
      <QueryFeedbackToast
        okMessage={okMessage}
        errorMessage={errorMessage}
        okTitle="Listo"
        errorTitle="Hubo un problema"
      />

      <div className="w-full">
        <ProfileForm
          defaultName={user.name ?? ""}
          defaultImage={user.image ?? ""}
          email={user.email}
          role={user.role}
        />
      </div>
    </section>
  );
}
