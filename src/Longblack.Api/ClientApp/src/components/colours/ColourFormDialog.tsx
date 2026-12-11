import { zodResolver } from '@hookform/resolvers/zod'
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { api } from '../../api/client'
import type { ColourDto } from '../../api/types'
import { useSnackbar } from '../../contexts/SnackbarContext'

const schema = z.object({
  code: z.string().trim().min(1, 'Code is required'),
  name: z.string().trim().min(1, 'Name is required'),
})

type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  colour?: ColourDto
}

export function ColourFormDialog({ open, onClose, colour }: Props) {
  const isEdit = !!colour
  const { showSuccess, showError } = useSnackbar()
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (open) {
      reset({ code: colour?.code ?? '', name: colour?.name ?? '' })
    }
  }, [open, colour, reset])

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      isEdit
        ? api.put<ColourDto>(`/api/colours/${colour!.id}`, values)
        : api.post<ColourDto>('/api/colours', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['colours'] })
      showSuccess(isEdit ? 'Colour updated.' : 'Colour created.')
      onClose()
    },
    onError: (err: unknown) => {
      const error = err as Error & { status?: number }
      if (error.status === 409) {
        setError(error.message.toLowerCase().includes('code') ? 'code' : 'name', {
          message: error.message,
        })
      } else {
        showError(error.message ?? 'Failed to save colour.')
      }
    },
  })

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Edit Colour' : 'New Colour'}</DialogTitle>
      <DialogContent>
        <TextField
          label="Code"
          fullWidth
          margin="normal"
          {...register('code')}
          error={!!errors.code}
          helperText={errors.code?.message}
        />
        <TextField
          label="Name"
          fullWidth
          margin="normal"
          {...register('name')}
          error={!!errors.name}
          helperText={errors.name?.message}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleSubmit((v) => mutation.mutate(v))}
          disabled={mutation.isPending}
          startIcon={mutation.isPending ? <CircularProgress size={16} /> : undefined}
        >
          {isEdit ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
