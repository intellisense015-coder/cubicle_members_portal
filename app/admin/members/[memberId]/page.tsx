import { AdminMemberDetail } from "@/components/admin-pages";

export default async function MemberDetailPage({ params }: { params: Promise<{ memberId: string }> }) {
  const { memberId } = await params;
  return <AdminMemberDetail memberId={memberId} />;
}
