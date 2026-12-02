import { ArchiveBreadcrumb } from "@/components/chrome/archive-breadcrumb";
import { ArchiveHeader } from "@/components/chrome/archive-header";

type Crumb = { href?: string; label: string; title?: string };

/** Header for archive pages without tabs or a year control. */
export function SimpleNavbar({ crumbs }: { crumbs: Crumb[] }) {
  return <ArchiveHeader breadcrumb={<ArchiveBreadcrumb items={crumbs} />} />;
}
