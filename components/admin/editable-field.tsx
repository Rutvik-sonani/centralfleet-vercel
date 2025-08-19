"use client"

import { useState } from "react"
import { Edit2, Check, X, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

interface EditableFieldProps {
  value: string | null | undefined
  onSave: (newValue: string) => Promise<boolean>
  placeholder?: string
  multiline?: boolean
  className?: string
  displayPrefix?: string
}

export default function EditableField({
  value,
  onSave,
  placeholder = "Click to edit...",
  multiline = false,
  className,
  displayPrefix = ""
}: EditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const displayValue = value || "No notes"
  
  const handleEdit = () => {
    setEditValue(value || "")
    setIsEditing(true)
  }

  const handleSave = async () => {
    if (editValue === (value || "")) {
      setIsEditing(false)
      return
    }

    setIsLoading(true)
    try {
      const success = await onSave(editValue.trim())
      if (success) {
        setIsEditing(false)
        toast({
          title: "Saved successfully",
          description: "The changes have been saved."
        })
      } else {
        toast({
          variant: "destructive",
          title: "Save failed",
          description: "Failed to save changes. Please try again."
        })
      }
    } catch (error) {
      console.error('Save error:', error)
      toast({
        variant: "destructive",
        title: "Save failed",
        description: "An error occurred while saving. Please try again."
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setEditValue("")
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!multiline && e.key === 'Enter') {
      e.preventDefault()
      handleSave()
    } else if (e.key === 'Escape') {
      handleCancel()
    }
  }

  if (isEditing) {
    const InputComponent = multiline ? Textarea : Input

    return (
      <div className={cn("flex items-start space-x-2", className)}>
        <div className="flex-1">
          <InputComponent
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoFocus
            className="w-full"
            rows={multiline ? 3 : undefined}
          />
        </div>
        <div className="flex space-x-1">
          <Button
            size="sm"
            variant="outline"
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Check className="h-3 w-3" />
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div 
      className={cn(
        "group flex items-center text-sm text-gray-500 cursor-pointer hover:text-gray-700 transition-colors",
        className
      )}
      onClick={handleEdit}
    >
      <span>{displayPrefix}{displayValue}</span>
      <Edit2 className="h-3 w-3 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  )
}