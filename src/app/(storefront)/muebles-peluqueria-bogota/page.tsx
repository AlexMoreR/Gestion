import { SedePage, sedePageMetadata } from "@/components/store/sede-page";

// Se arma en cada visita (como /camilla-para-pestanas) para no leer la base al compilar.
export const dynamic = "force-dynamic";

export function generateMetadata() {
  return sedePageMetadata("bogota");
}

export default function MueblesPeluqueriaBogotaPage() {
  return <SedePage sede="bogota" />;
}
