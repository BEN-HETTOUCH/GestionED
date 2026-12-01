import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Modal from './Modal'
import Textarea from './Textarea'
import Button from './Button'

/**
 * RejectModal — refusal dialog with a required, concise reason.
 *
 * Props:
 *  isOpen, onClose,
 *  onReject(reason: string) — called on valid submit,
 *  title, isLoading
 */

const schema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'La raison doit comporter au moins 10 caractères.')
    .max(200, 'Maximum 200 caractères.')
    .refine((reason) => reason.split(/\r\n|\r|\n/).length <= 2, 'Le motif doit tenir sur une ou deux lignes.'),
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
          placeholder="Expliquez la raison du refus en une ou deux lignes…"
          rows={2}
          maxLength={200}
          error={errors.reason?.message}
          helperText="Obligatoire, 10 à 200 caractères, sur une ou deux lignes. Visible par l'auteur."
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
