import {
  FileText,
  FileSpreadsheet,
  Presentation,
  FileCode,
  Image as ImageIcon,
  File,
} from 'lucide-react'

export function FileTypeIcon({ type = 'pdf', className = 'h-5 w-5' }) {
  const t = (type || '').toLowerCase().replace('.', '')

  switch (t) {
    case 'pdf':
      return <FileText className={`${className} text-rose-500`} />
    case 'xlsx':
    case 'xls':
    case 'csv':
      return <FileSpreadsheet className={`${className} text-emerald-500`} />
    case 'pptx':
    case 'ppt':
      return <Presentation className={`${className} text-amber-500`} />
    case 'docx':
    case 'doc':
      return <FileText className={`${className} text-indigo-500`} />
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'svg':
      return <ImageIcon className={`${className} text-purple-500`} />
    case 'txt':
    case 'json':
      return <FileCode className={`${className} text-slate-500`} />
    default:
      return <File className={`${className} text-slate-400`} />
  }
}
