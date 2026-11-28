import { FileText, Plus, Trash2, Download, Search } from 'lucide-react'
import { Button, Badge, Avatar } from '@/components/ui'
import DSSection, { DSRow } from './DSSection'

export default function ActionsSection() {
  return (
    <>
      {/* Buttons */}
      <DSSection
        id="buttons"
        title="Buttons"
        description="4 variants × 3 sizes, loading state, icon slots."
      >
        <DSRow label="Variants">
          <Button variant="primary">Principal</Button>
          <Button variant="secondary">Secondaire</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </DSRow>

        <DSRow label="Sizes">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </DSRow>

        <DSRow label="With icons">
          <Button iconLeft={<Plus size={16} />}>Nouveau</Button>
          <Button variant="secondary" iconLeft={<Download size={16} />}>Exporter</Button>
          <Button variant="danger" iconLeft={<Trash2 size={16} />}>Supprimer</Button>
        </DSRow>

        <DSRow label="Loading">
          <Button loading>Chargement…</Button>
          <Button variant="secondary" loading size="sm">Chargement…</Button>
        </DSRow>

        <DSRow label="Disabled">
          <Button disabled>Désactivé</Button>
          <Button variant="ghost" disabled>Ghost</Button>
        </DSRow>
      </DSSection>

      {/* Badges */}
      <DSSection id="badges" title="Badges" description="6 color variants.">
        <DSRow label="Variants">
          <Badge variant="primary">Primary</Badge>
          <Badge variant="accent">Accent</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="danger">Danger</Badge>
          <Badge variant="neutral">Neutral</Badge>
          <Badge variant="outline">Outline</Badge>
        </DSRow>
        <DSRow label="Sizes">
          <Badge variant="primary" size="sm">Small</Badge>
          <Badge variant="accent" size="md">Medium</Badge>
        </DSRow>
        <DSRow label="With icon">
          <Badge variant="primary" size="md">
            <FileText size={11} /> Document
          </Badge>
        </DSRow>
      </DSSection>

      {/* Avatars */}
      <DSSection id="avatars" title="Avatars" description="Image or initials fallback with deterministic pastel colors.">
        <DSRow label="Sizes">
          <Avatar size="xs" name="Alice Dupont" />
          <Avatar size="sm" name="Bob Martin" />
          <Avatar size="md" name="Claire Durand" />
          <Avatar size="lg" name="David Lemaire" />
          <Avatar size="xl" name="Emilie Roux" />
        </DSRow>
        <DSRow label="Different names">
          {['Jean Valjean','Marie Curie','Hugo Boss','Lisa Stansfield'].map(n => (
            <Avatar key={n} name={n} size="md" />
          ))}
        </DSRow>
      </DSSection>
    </>
  )
}
