import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Hero, Services, Process, Projects, About, Contact } from "@/components/Sections";
import { listProjects } from "@/lib/projects";

export const revalidate = 300;

export default async function Home() {
  const items = await listProjects();
  return (
    <>
      <Header />
      <main id="main">
        <Hero /><Services /><Process /><Projects items={items} /><About /><Contact />
      </main>
      <Footer />
    </>
  );
}
