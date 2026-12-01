import type { FormEventHandler, ReactNode } from 'react'

type FormCardProps = {
  title: string
  titleId?: string
  onSubmit?: FormEventHandler<HTMLFormElement>
  noValidate?: boolean
  widthClassName?: string
  children: ReactNode
}

const FormCard = ({
  title,
  titleId,
  onSubmit,
  noValidate,
  widthClassName = 'max-w-md',
  children,
}: FormCardProps) => (
  <form
    onSubmit={onSubmit}
    noValidate={noValidate}
    className={`mx-auto w-full ${widthClassName} overflow-hidden rounded-2xl border border-pebble bg-white shadow-sm`}
  >
    <div className="bg-ocean px-6 py-4 text-center">
      <h1 id={titleId} className="text-xl font-bold text-cream">
        {title}
      </h1>
    </div>

    <div className="space-y-5 p-6">{children}</div>
  </form>
)

export default FormCard
