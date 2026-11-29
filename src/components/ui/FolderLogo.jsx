export default function FolderLogo({ className = "h-10 w-12" }) {
  return (
    <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
      {/* dos du dossier (contour + onglet) */}
      <path
        d="M8 44V9a4 4 0 0 1 4-4h12.5a4 4 0 0 1 2.9 1.2L31 10h23a4 4 0 0 1 4 4v7"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* face avant pleine */}
      <path
        d="M13 22h46.5a2.5 2.5 0 0 1 2.4 3.2l-6.2 19.8A4.5 4.5 0 0 1 51.4 48H9.5a3.5 3.5 0 0 1-3.3-4.6L10.6 24A3 3 0 0 1 13 22Z"
        fill="currentColor"
      />
    </svg>
  );
}
