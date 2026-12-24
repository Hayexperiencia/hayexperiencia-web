import Hero from "@/components/home/Hero";
import CampaignBanner from "@/components/home/CampaignBanner";
import SearchBar from "@/components/home/SearchBar";
import FeaturedProperties from "@/components/home/FeaturedProperties";
import ProjectsPreview from "@/components/home/ProjectsPreview";
import WhyUs from "@/components/home/WhyUs";
import ContactForm from "@/components/ui/ContactForm";
import { getHomepage, getProjects } from "@/lib/catalogo";

export const revalidate = 3600;

const PROJECT_IMAGES: Record<string, string> = {
  aluna: "/images/proyectos/aluna-hero.png",
  "el-faro": "/images/proyectos/el-faro-hero.jpg",
  remanso: "/images/hero-oriente.jpg",
  aquaverde: "/images/proyectos/aquaverde-hero.webp",
};

const PROJECT_BADGES: Record<string, (p: { priceFrom?: string | null; availableUnits?: number | null; totalUnits?: number | null; status?: string | null }) => string> = {
  aluna: (p) => (p.priceFrom ? `Desde $${Math.round(Number(p.priceFrom) / 1_000_000)}M` : "Preventa"),
  "el-faro": () => "En desarrollo",
  remanso: () => "Últimas unidades",
  aquaverde: () => "Entrega Dic 2026",
};

function buildProjectCards(projects: Awaited<ReturnType<typeof getProjects>>) {
  if (!projects) return undefined;
  return projects.map((p) => ({
    name: p.name,
    description: p.tagline ?? "",
    href: `/proyectos/${p.slug}`,
    badge: (PROJECT_BADGES[p.slug] ?? (() => p.status ?? "Disponible"))(p),
    image: PROJECT_IMAGES[p.slug] ?? "/images/hero-oriente.jpg",
  }));
}

export default async function Home() {
  const [homepage, projects] = await Promise.all([getHomepage(), getProjects()]);
  const projectCards = buildProjectCards(projects);

  return (
    <>
      <Hero
        headline={homepage?.hero?.headline}
        subhead={homepage?.hero?.subhead}
      />
      <CampaignBanner />
      <section className="py-10 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SearchBar />
        </div>
      </section>
      <FeaturedProperties />
      <ProjectsPreview projects={projectCards} />
      <WhyUs />

      {/* CTA final con formulario */}
      <section className="py-20 bg-[var(--color-primary)]">
        <div className="mx-auto max-w-4xl px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              ¿Listo para dar el paso?
            </h2>
            <p className="mt-4 text-gray-300 text-lg">
              Déjanos tus datos y un asesor te contactará hoy. Sin compromiso.
            </p>
            <div className="mt-6 flex items-center gap-4">
              <a
                href="https://wa.me/573104414632?text=Hola%2C%20quiero%20información%20sobre%20propiedades"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#25D366] text-white font-semibold hover:bg-[#20BD5A] transition-colors"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                WhatsApp
              </a>
            </div>
          </div>
          <ContactForm
            source="home-cta"
            showMessage={true}
            compact={false}
            className="bg-white rounded-2xl p-8"
          />
        </div>
      </section>

      {/* Banner final */}
      <section className="py-16 bg-[var(--color-accent)]">
        <div className="mx-auto max-w-3xl text-center px-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-primary)]">
            Más de 10 años transformando sueños en hogares
          </h2>
          <p className="mt-3 text-[var(--color-primary)]/80">
            {homepage?.intro
              ? homepage.intro.replace(/\*\*/g, "")
              : "4 proyectos activos | 10 municipios del Oriente Antioqueño"}
          </p>
        </div>
      </section>
    </>
  );
}
