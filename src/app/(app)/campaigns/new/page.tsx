import { PageHeader } from "@/components/app/page-header";
import { CampaignForm } from "@/components/forms/campaign-form";

export default function NewCampaignPage() {
  return (
    <>
      <PageHeader title="New campaign" description="Choose the campaign window and cadence. Empty post slots will be generated automatically." />
      <CampaignForm />
    </>
  );
}
