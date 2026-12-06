import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { ConstructorProfileLayout } from "@/components/constructor/constructor-profile-layout";
import { CareerProfileSkeleton } from "@/components/career/career-skeletons";
import { getConstructorProfile } from "@/server/queries/constructor";
import { getTeamBackdrop } from "@/server/queries/media";
import { seasonLogoMarks } from "@/lib/media/team-logos";

type ConstructorLayoutProps = {
  children: ReactNode;
  params: Promise<{ id: string }>;
};

export default function ConstructorLayout({ children, params }: ConstructorLayoutProps) {
  return (
    <Suspense fallback={<CareerProfileSkeleton label="loadingTeam" rows={4} />}>
      <ConstructorLayoutContent params={params}>{children}</ConstructorLayoutContent>
    </Suspense>
  );
}

async function ConstructorLayoutContent({ children, params }: ConstructorLayoutProps) {
  const { id } = await params;
  const [profile, photo] = await Promise.all([getConstructorProfile(id), getTeamBackdrop(id)]);
  if (!profile) notFound();
  const backdrop = photo ? { src: photo.src, credit: photo.credit, pageUrl: photo.pageUrl, alt: profile.fullName } : null;

  const seasonMarks = seasonLogoMarks(profile.id, profile.careerYears);

  return (
    <ConstructorProfileLayout profile={profile} seasonMarks={seasonMarks} backdrop={backdrop}>
      {children}
    </ConstructorProfileLayout>
  );
}
