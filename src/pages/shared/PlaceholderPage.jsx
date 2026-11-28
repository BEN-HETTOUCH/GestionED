import { motion } from 'framer-motion'
import { FolderGit2, ArrowRight } from 'lucide-react'
import PageHeader from '@/components/ui/PageHeader'
import EmptyState from '@/components/ui/EmptyState'
import Card from '@/components/ui/Card'

export default function PlaceholderPage({ title, description, badge }) {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge={badge}
      />

      <Card className="p-8 border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40">
        <EmptyState
          icon={<FolderGit2 className="h-10 w-10 text-primary-500" />}
          title={`Espace ${title}`}
          description={description || "Cette section est prête à accueillir les composants et données de ce module."}
          action={{
            label: "En savoir plus",
            icon: <ArrowRight className="h-4 w-4" />,
            onClick: () => {},
          }}
        />
      </Card>
    </div>
  )
}
