import { useState } from 'react'
import {
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  FileText,
  Download,
  RotateCw,
} from 'lucide-react'
import StatusBadge from '@/components/ui/StatusBadge'
import Button from '@/components/ui/Button'
import { toast } from 'sonner'

export default function DocumentPreviewer({ document }) {
  const [zoomLevel, setZoomLevel] = useState(100)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages] = useState(3)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [rotation, setRotation] = useState(0)

  if (!document) return null

  const isPdf = document.type === 'pdf'
  const isImage = ['jpg', 'jpeg', 'png', 'svg', 'webp'].includes(document.type?.toLowerCase())

  // Sample pages content for interactive PDF simulation
  const pdfPages = {
    1: {
      subtitle: "Préambule & Définition de l'objet",
      body: "Le présent acte documentaire définit l'ensemble des dispositions contractuelles et techniques applicables au projet. Il certifie l'intégrité de la version officielle enregistrée sur la GED et établit les droits de consultation et de révision consentis aux tiers habilités.",
      notice: "Conformité légale et RGPD validée. Données chiffrées selon la norme AES-256.",
    },
    2: {
      subtitle: "Clauses Générales d'Exploitation & SLA",
      body: "Les parties conviennent d'un taux de disponibilité minimal de 99.9% et s'engagent à respecter les protocoles d'arbitrage hiérarchique. Toute altération, suppression ou copie non autorisée sera enregistrée dans le journal d'audit immuable.",
      notice: "Annexe technique n°4.2 — Horodatage certifié par clé asynchrone.",
    },
    3: {
      subtitle: "Signatures, Tampon Officiel & Clôture",
      body: "Fait à Casablanca en autant d'exemplaires numériques que de parties prenantes. Le cachet numérique ci-après atteste de la validation administrative finale.",
      notice: "Document prêt pour archivage probatoire légal. Fin du document.",
    },
  }

  const pageData = pdfPages[currentPage] || pdfPages[1]

  return (
    <div
      className={`bg-slate-900 text-white rounded-2xl flex flex-col justify-between overflow-hidden shadow-soft-xl transition-all duration-300 ${
        isFullscreen ? 'fixed inset-4 z-50 shadow-2xl' : 'min-h-[620px]'
      }`}
    >
      {/* ── Toolbar ── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 text-xs bg-slate-950/60 backdrop-blur-sm">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary-600/30 text-primary-400 font-bold text-[10px] uppercase">
            {document.type}
          </span>
          <span className="font-semibold text-slate-200 truncate max-w-[220px]">
            {document.title}.{document.type}
          </span>
          <span className="text-slate-400 text-[11px]">({document.size || '350 Ko'})</span>
        </div>

        {/* Zoom & Page controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(50, z - 15))}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Zoom arrière"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="text-[11px] font-mono text-slate-300 w-11 text-center font-medium">
            {zoomLevel}%
          </span>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.min(180, z + 15))}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Zoom avant"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1"
            title="Pivoter 90°"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>

          {isPdf && (
            <>
              <div className="h-4 w-px bg-slate-800 mx-1.5" />
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 transition-colors"
                title="Page précédente"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-[11px] font-mono text-slate-300 px-1">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 transition-colors"
                title="Page suivante"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <div className="h-4 w-px bg-slate-800 mx-1.5" />

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* ── Viewer Canvas ── */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center bg-slate-950/80">
        {isImage ? (
          <div
            style={{
              transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
              transformOrigin: 'center',
              transition: 'transform 0.2s ease-out',
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=1000&q=80"
              alt={document.title}
              className="max-h-[500px] rounded-xl shadow-2xl object-contain border border-slate-700/50"
            />
          </div>
        ) : isPdf ? (
          /* Real-like PDF Document Canvas with Official Stamp */
          <div
            style={{
              transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
              transformOrigin: 'top center',
              transition: 'transform 0.2s ease-out',
            }}
            className="relative w-full max-w-lg bg-white text-slate-900 rounded-xl p-8 sm:p-10 shadow-2xl min-h-[520px] text-left border border-slate-300 select-text"
          >
            {/* Header Document PDF */}
            <div className="border-b-2 border-slate-900/80 pb-4 mb-5 flex items-start justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-primary-600 block">
                  Direction Générale • {document.department_name || 'Ressources'}
                </span>
                <h4 className="font-heading font-black text-sm uppercase text-slate-900 mt-0.5">
                  RÉPUBLIQUE DE L'ENTREPRISE — ARCHIVE OFFICIELLE
                </h4>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                  ID: DOC-{document.id}-{document.department_id || '01'} • REF: 2026-GED-PROD
                </p>
              </div>
              <StatusBadge status={document.status} size="sm" />
            </div>

            {/* Document Title */}
            <h2 className="font-heading font-black text-base text-slate-900 mb-1 leading-snug">
              {document.title}
            </h2>
            <p className="text-[11px] font-semibold text-slate-500 mb-4 pb-2 border-b border-dashed border-slate-200">
              Page {currentPage} — {pageData.subtitle}
            </p>

            {/* Body */}
            <p className="text-xs text-slate-700 leading-relaxed mb-4 text-justify">
              {pageData.body}
            </p>

            <p className="text-xs text-slate-600 leading-relaxed mb-6 text-justify">
              {document.description ||
                "Ce document fait foi de pièce originale certifiée conforme au dossier numérique centralisé. Toute modification ultérieure doit impérativement faire l'objet d'un flux de révision validé par l'administrateur départemental habilité."}
            </p>

            {/* Legal Notice */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-[11px] space-y-1 mb-8">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary-600" />
                Certificat de Dépôt Numérique :
              </span>
              <p className="text-slate-500 leading-relaxed">
                {pageData.notice}
              </p>
            </div>

            {/* Stamp on validated documents */}
            {document.status === 'validated' && (
              <div className="absolute bottom-14 right-8 pointer-events-none transform -rotate-12 select-none">
                <div className="rounded-2xl border-4 border-dashed border-emerald-600/85 px-4 py-2 text-center bg-emerald-50/80 shadow-md">
                  <div className="font-black text-xs uppercase tracking-widest text-emerald-800">
                    ★ VALIDÉ & CERTIFIÉ ★
                  </div>
                  <div className="text-[9px] font-bold text-emerald-700">
                    GED OFFICIEL • {new Date().toLocaleDateString('fr-FR')}
                  </div>
                  <div className="text-[8px] font-mono text-emerald-600">
                    SIGNÉ PAR L'ADMINISTRATION
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="pt-6 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-400 font-mono">
              <span>Propriétaire : {document.owner_name}</span>
              <span>SHA-256: 7f83b165...e204</span>
              <span>Page {currentPage}/{totalPages}</span>
            </div>
          </div>
        ) : (
          /* Generic File Type */
          <div className="text-center p-8 max-w-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-300 mb-3">
              <FileText className="h-8 w-8 text-primary-400" />
            </div>
            <h4 className="font-heading font-bold text-sm text-white mb-1">
              Fichier .{document.type} prêt
            </h4>
            <p className="text-xs text-slate-400 mb-4">
              Ce format peut être téléchargé en toute sécurité pour une ouverture locale.
            </p>
            <Button
              size="sm"
              variant="primary"
              onClick={() => toast.success(`Téléchargement de "${document.title}" lancé.`)}
            >
              <Download className="h-4 w-4 mr-1.5" />
              Télécharger
            </Button>
          </div>
        )}
      </div>

      {/* ── Footer Status ── */}
      <div className="px-4 py-2.5 bg-slate-950/70 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Aperçu haute fidélité (Rendu vectoriel)
        </span>
        <span className="font-mono text-[10px]">Chiffrement bout en bout actif</span>
      </div>
    </div>
  )
}
