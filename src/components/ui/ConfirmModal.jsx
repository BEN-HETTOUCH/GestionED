import Modal from './Modal'
import Button from './Button'

/**
 * ConfirmModal — simple confirmation dialog.
 *
 * Props:
 *  isOpen, onClose, onConfirm,
 *  title, description,
 *  confirmLabel, cancelLabel,
 *  variant ('danger' | 'primary'),
 *  isLoading
 */
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirmer l'action",
  description,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  variant = 'danger',
  isLoading = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      {description && (
        <p className="mb-6 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {description}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button
          variant="ghost"
          size="md"
          onClick={onClose}
          disabled={isLoading}
        >
          {cancelLabel}
        </Button>
        <Button
          variant={variant}
          size="md"
          onClick={onConfirm}
          loading={isLoading}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
