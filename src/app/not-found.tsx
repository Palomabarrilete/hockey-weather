import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mt-24 text-center">
      <p className="text-lg font-bold">Página no encontrada</p>
      <Link href="/" className="mt-3 inline-block text-turf underline">Volver al inicio</Link>
    </div>
  );
}
