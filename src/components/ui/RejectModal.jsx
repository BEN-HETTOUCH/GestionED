import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Modal from './Modal'
import Textarea from './Textarea'
import Button from './Button'

/**
 * RejectModal — refusal dialog with REQUIRED reason textarea (min 10 chars).
 *
 * Props:
 *  isOpen, onClose,
 *  onReject(reason: string) — called on valid submit,
 *  title, isLoading
 */

const schema = z.object({
  reason: z
    .string()
    .min(10, 'La raison doit comporter au moins 10 caractères.')
    .max(500, 'Maximum 500 caractères.'),
})

export default function RejectModal({
  isOpen,
  onClose,
  onReject,
  title = 'Refuser le document',
  isLoading = false,
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { reason: '' },
  })

  function onSubmit({ reason }) {
    onReject(reason)
  }

  function handleClose() {
    reset()
    onClose()
  }

  // Reset form when modal closes
  if (!isOpen && errors.reason) reset()

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="md">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Textarea
          label="Motif du refus"
          placeholder="Expliquez la raison du refus (minimum 10 caractères)…"
          rows={4}
          error={errors.reason?.message}
          helperText="Obligatoire. Cette raison sera visible par l'auteur du document."
          {...register('reason')}
        />

        <div className="flex justify-end gap-3 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={handleClose}
            disabled={isLoading}
          >
            Annuler
          </Button>
          <Button type="submit" variant="danger" size="md" loading={isLoading}>
            Refuser
          </Button>
        </div>
      </form>
    </Modal>
  )
}
