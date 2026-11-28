import { Mail, Lock, Search } from 'lucide-react'
import { Input, Textarea, Select, Checkbox, Card, Skeleton, SkeletonCard, EmptyState, StatusBadge, ExpiryBadge } from '@/components/ui'
import DSSection, { DSGrid, DSRow } from './DSSection'
import { FileX } from 'lucide-react'

export default function FormsSection() {
  return (
    <>
      {/* Form Fields */}
      <DSSection id="forms" title="Form Fields" description="Input, Textarea, Select, Checkbox — all react-hook-form ready via forwardRef.">
        <DSGrid cols="grid-cols-1 sm:grid-cols-2">
          <Input label="Nom d'utilisateur" placeholder="jean.dupont" />
          <Input label="Email" placeholder="jean@example.com" iconLeft={<Mail size={16} />} />
          <Input label="Mot de passe" type="password" iconLeft={<Lock size={16} />} helperText="8 caractères minimum." />
          <Input label="Recherche" placeholder="Chercher…" iconLeft={<Search size={16} />} />
          <Input label="Avec erreur" defaultValue="valeur incorrecte" error="Ce champ est invalide." />
          <Select label="Département" placeholder="Choisir…">
            <option value="rh">Ressources Humaines</option>
            <option value="it">Informatique</option>
            <option value="finance">Finance</option>
          </Select>
        </DSGrid>

        <Textarea label="Description" placeholder="Rédigez une description…" helperText="Max 500 caractères." />
        <Textarea label="Avec erreur" error="Ce champ est obligatoire." rows={3} />

        <DSRow label="Checkboxes">
          <Checkbox label="Je suis d'accord" defaultChecked />
          <Checkbox label="Option désactivée" disabled />
          <Checkbox label="Avec erreur" error="Vous devez accepter." />
        </DSRow>
      </DSSection>

      {/* Card */}
      <DSSection id="cards" title="Cards" description="Hover variant with spring lift.">
        <DSGrid cols="grid-cols-1 sm:grid-cols-3">
          <Card padding="md">
            <p className="font-semibold text-[var(--color-text-primary)]">Card standard</p>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">Contenu quelconque.</p>
          </Card>
          <Card padding="md" hover>
            <p className="font-semibold text-[var(--color-text-primary)]">Card avec hover ✦</p>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">Passez la souris dessus.</p>
          </Card>
          <Card padding="sm">
            <p className="text-sm font-medium text-[var(--color-text-primary)]">Padding sm</p>
          </Card>
        </DSGrid>
      </DSSection>

      {/* Status & Expiry Badges */}
      <DSSection id="status-badges" title="StatusBadge & ExpiryBadge" description="Document and version statuses with French labels. Expiry badge with dynamic color thresholds.">
        <DSRow label="Document statuses">
          {['draft','pending','validated','rejected','archived'].map(s => (
            <StatusBadge key={s} status={s} />
          ))}
        </DSRow>
        <DSRow label="Version statuses">
          {['pending','official','rejected','superseded'].map(s => (
            <StatusBadge key={s} status={s} />
          ))}
        </DSRow>
        <DSRow label="ExpiryBadge (thresholds)">
          <ExpiryBadge expiresAt={new Date(Date.now() - 1000)} />
          <ExpiryBadge expiresAt={new Date(Date.now() + 1000 * 60 * 60 * 5)} />
          <ExpiryBadge expiresAt={new Date(Date.now() + 1000 * 60 * 60 * 24 * 2)} />
          <ExpiryBadge expiresAt={new Date(Date.now() + 1000 * 60 * 60 * 24 * 5)} />
          <ExpiryBadge expiresAt={new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)} />
        </DSRow>
      </DSSection>

      {/* Skeleton */}
      <DSSection id="skeleton" title="Skeleton" description="Shimmer loading placeholders.">
        <div className="space-y-3 max-w-sm">
          <Skeleton height="h-5" width="w-2/3" />
          <Skeleton height="h-4" />
          <Skeleton height="h-4" width="w-4/5" />
        </div>
        <SkeletonCard className="max-w-sm mt-4" />
      </DSSection>

      {/* EmptyState */}
      <DSSection id="empty-state" title="EmptyState" description="Zero-data placeholder with optional CTA.">
        <div className="rounded-2xl border border-[var(--color-border)]">
          <EmptyState
            icon={<FileX />}
            title="Aucun document trouvé"
            description="Téléversez votre premier document pour commencer."
            action={{ label: 'Téléverser', onClick: () => {} }}
          />
        </div>
      </DSSection>
    </>
  )
}
