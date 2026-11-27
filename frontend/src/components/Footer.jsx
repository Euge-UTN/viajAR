export default function Footer() {
  return (
    <footer className="bg-[#3F5145] text-white text-center py-4 text-sm border-t border-[#7DA3A1]">
      <p>© {new Date().getFullYear()} ViajAR - Plataforma de Turismo</p>

      <p className="mt-1 text-xs">
        Datos geográficos ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-[#BAC8B1]"
        >
          colaboradores de OpenStreetMap
        </a>
        . Licencia ODbL.
      </p>
    </footer>
  );
}
