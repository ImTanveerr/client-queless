"use client"

import { FormInput, FormTextarea } from "@/components/shared/form/FormInput"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { createSpecialtyAction } from "@/services/specialty.services"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ImagePlus, Loader2, Plus, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

const MAX_ICON_BYTES = 2 * 1024 * 1024

const CreateSpecialtyDialog = ({ existingTitles }: { existingTitles: string[] }) => {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [icon, setIcon] = useState<File | null>(null)
  const [errors, setErrors] = useState<{ title?: string; icon?: string }>({})

  const previewUrl = useMemo(() => (icon ? URL.createObjectURL(icon) : null), [icon])
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const reset = () => {
    setTitle("")
    setDescription("")
    setIcon(null)
    setErrors({})
  }

  const { mutateAsync, isPending } = useMutation({ mutationFn: createSpecialtyAction })

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, icon: "Please choose an image file" }))
      return
    }
    if (file.size > MAX_ICON_BYTES) {
      setErrors((prev) => ({ ...prev, icon: "Icon must be 2 MB or smaller" }))
      return
    }
    setErrors((prev) => ({ ...prev, icon: undefined }))
    setIcon(file)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmedTitle = title.trim()

    if (!trimmedTitle) {
      setErrors({ title: "Title is required" })
      return
    }
    if (trimmedTitle.length > 100) {
      setErrors({ title: "Title must be at most 100 characters" })
      return
    }
    if (existingTitles.some((existing) => existing.toLowerCase() === trimmedTitle.toLowerCase())) {
      setErrors({ title: "A specialty with this title already exists" })
      return
    }

    const formData = new FormData()
    formData.append("title", trimmedTitle)
    if (description.trim()) formData.append("description", description.trim())
    if (icon) formData.append("file", icon)

    const result = await mutateAsync(formData)
    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success(`"${trimmedTitle}" created. You can now assign it to doctors.`)
    setOpen(false)
    reset()
    void queryClient.invalidateQueries({ queryKey: ["specialties"] })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" />
          Add specialty
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add specialty</DialogTitle>
            <DialogDescription>
              Specialties are assigned to doctors and let patients filter doctors by field.
            </DialogDescription>
          </DialogHeader>

          <FormInput
            id="specialty-title"
            label="Title"
            placeholder="e.g. Cardiology"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            error={errors.title}
            autoComplete="off"
          />

          <FormTextarea
            id="specialty-description"
            label="Description (optional)"
            placeholder="What does this specialty cover?"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />

          <div className="space-y-1.5">
            <Label htmlFor="specialty-icon" className={errors.icon ? "text-destructive" : undefined}>
              Icon (optional)
            </Label>
            <div className="flex items-center gap-3">
              <Avatar className="h-14 w-14 rounded-lg">
                {previewUrl && <AvatarImage src={previewUrl} alt="Icon preview" className="object-cover" />}
                <AvatarFallback className="rounded-lg">
                  <ImagePlus className="h-5 w-5 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  {icon ? "Change image" : "Upload image"}
                </Button>
                {icon && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setIcon(null)}>
                    <X className="h-4 w-4" />
                    Remove
                  </Button>
                )}
              </div>
              <input
                ref={fileInputRef}
                id="specialty-icon"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleFileChange}
              />
            </div>
            {errors.icon ? (
              <p role="alert" className="text-sm text-destructive">{errors.icon}</p>
            ) : (
              <p className="text-xs text-muted-foreground">{icon ? icon.name : "PNG, JPG or SVG, up to 2 MB"}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isPending ? "Creating..." : "Create specialty"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CreateSpecialtyDialog
