import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/apiClient'
import { useLogin } from '../hooks'
import {
  OUTLINE_BUTTON_CLASSES,
  PRIMARY_BUTTON_CLASSES,
} from './shared/buttonStyles'
import FormCard from './shared/FormCard'
import FormField from './shared/FormField'
import { ERROR_BOX_CLASSES } from './shared/formStyles'

const errorMessage = (error: unknown) =>
  error instanceof ApiError && error.status === 401
    ? 'Invalid email or password.'
    : 'Something went wrong. Please try again.'

// Replaces a tab's content while someone signs in. On success the app
// switches to the signed-in view, so there is nothing to do here afterwards.
type SignInFormProps = {
  onCancel: () => void
}

const SignInForm = ({ onCancel }: SignInFormProps) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { mutate, isPending, error } = useLogin()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    mutate(
      { email, password },
      // Keep the email for another try, but never leave a rejected password behind.
      { onError: () => setPassword('') },
    )
  }

  return (
    <FormCard title="Sign In" onSubmit={handleSubmit}>
      <FormField label="Email">
        {(props) => (
          <input
            {...props}
            type="email"
            autoComplete="email"
            autoFocus
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        )}
      </FormField>

      <FormField label="Password">
        {(props) => (
          <input
            {...props}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}
      </FormField>

      {error && (
        <p role="alert" className={ERROR_BOX_CLASSES}>
          {errorMessage(error)}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className={`w-full ${PRIMARY_BUTTON_CLASSES}`}
      >
        {isPending ? 'Signing in…' : 'Sign In'}
      </button>

      <button
        type="button"
        onClick={onCancel}
        disabled={isPending}
        className={`w-full ${OUTLINE_BUTTON_CLASSES}`}
      >
        Cancel
      </button>
    </FormCard>
  )
}

export default SignInForm
