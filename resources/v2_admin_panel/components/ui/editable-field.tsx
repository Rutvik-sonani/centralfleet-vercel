"use client"

import type { ReactNode } from "react"

interface EditableFieldProps {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  className?: string
}

export function EditableField({ children, onClick, disabled = false, className = "" }: EditableFieldProps) {
  if (disabled || !onClick) {
    return <div className={className}>{children}</div>
  }

  return (
    <div className={`cursor-pointer transition-colors duration-200 ${className}`} onClick={onClick}>
      {children}
    </div>
  )
}
