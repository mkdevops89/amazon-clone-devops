import { redirect } from "next/navigation";

type HomeProps = Readonly<{
  searchParams: Promise<{ search?: string | string[] }>;
}>;

export default async function Home({ searchParams }: HomeProps) {
  const { search } = await searchParams;
  if (typeof search === "string" && search.trim()) {
    redirect(`/home?${new URLSearchParams({ search })}`);
  }

  redirect("/catalog");
}
