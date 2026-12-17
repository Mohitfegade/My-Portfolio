import { notFound } from "next/navigation";

export default async function DevActivityPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const [{ FIXTURE_PANELS }, { default: ActivityPreviewClient }] =
    await Promise.all([
      import("@/lib/activity/fixtures"),
      import("./ActivityPreviewClient"),
    ]);

  return <ActivityPreviewClient panels={FIXTURE_PANELS} />;
}
