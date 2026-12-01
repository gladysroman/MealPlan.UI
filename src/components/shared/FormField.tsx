import { useId, type ReactNode } from 'react'
import { FIELD_ERROR_CLASSES, INPUT_CLASSES, LABEL_CLASSES } from './formStyles'

export type FormFieldControlProps = {
  id: string
  className: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

type FormFieldProps = {
  label: string
  optional?: boolean
  hideLabel?: boolean
  error?: string
  children: (props: FormFieldControlProps) => ReactNode
}

const FormField = ({
  label,
  optional,
  hideLabel,
  error,
  children,
}: FormFieldProps) => {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="space-y-2">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : LABEL_CLASSES}>
        {label}
        {optional && (
          <span className="font-normal text-taupe"> (optional)</span>
        )}
      </label>
      {children({
        id,
        className: INPUT_CLASSES,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} role="alert" className={FIELD_ERROR_CLASSES}>
          {error}
        </p>
      )}
    </div>
  )
}

export default FormField
