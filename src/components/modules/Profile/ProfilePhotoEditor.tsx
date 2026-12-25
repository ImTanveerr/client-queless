"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { updateMyProfileAction } from "@/services/profile.services"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Camera, Loader2, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

// Must match the backend limits (profilePhotoUpload in multer.config.ts).
const MAX_BYTES = 2 * 1024 * 1024
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"]

interface ProfilePhotoEditorProps {
  name: string
  photoUrl?: string | null
}

const initials = (name: string) =>
  name.split(" ").map((part) => part.charAt(0).toUpperCase()).join("").slice(0, 2)

/** Avatar with change/remove controls. Uploads straight away (Cloudinary via PATCH /users/me). */
const ProfilePhotoEditor = ({ name, photoUrl }: ProfilePhotoEditorProps) => {
  const queryClient = useQueryClient()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)

  // Release the local preview URL when it's replaced or the component unmounts.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const { mutate, isPending } = useMutation({
    mutationFn: updateMyProfileAction,
    onSuccess: (result, formData) => {
      setPreview(null)
      if (!result.success) {
        toast.error(result.message)
        return
      }
      toast.success(formData.has("profilePhoto") ? "Profile photo updated" : "Profile photo removed")
      void queryClient.invalidateQueries({ queryKey: ["me"] })
      router.refresh() // navbar + sidebar avatars come from the server layout
    },
    onError: () => {
      setPreview(null)
      toast.error("Couldn't update the photo. Please try again.")
    },
  })

  const handleFile = (file: File | undefined) => {
    if (!file) return
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WebP image.")
      return
    }
    if (file.size > MAX_BYTES) {
      toast.error("That image is larger than 2 MB. Please choose a smaller one.")
      return
    }

    setPreview(URL.createObjectURL(file))
    const formData = new FormData()
    formData.append("data", JSON.stringify({}))
    formData.append("profilePhoto", file)
    mutate(formData)
  }

  const handleRemove = () => {
    const formData = new FormData()
    formData.append("data", JSON.stringify({ removePhoto: true }))
    mutate(formData)
  }

  const shown = preview ?? photoUrl ?? undefined

  return (
    <div className="flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isPending}
        className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait"
        aria-label={photoUrl ? "Change profile photo" : "Upload a profile photo"}
      >
        <Avatar className="h-24 w-24 shadow-md ring-4 ring-card sm:h-32 sm:w-32">
          <AvatarImage src={shown} alt="" className="object-cover" />
          <AvatarFallback className="bg-teal-100 text-3xl font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">{initials(name)}</AvatarFallback>
        </Avatar>
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white transition-opacity",
            isPending ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
          )}
          aria-hidden="true"
        >
          {isPending ? <Loader2 className="h-6 w-6 animate-spin" /> : <Camera className="h-6 w-6" />}
        </span>
        <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow" aria-hidden="true">
          <Camera className="h-4 w-4" />
        </span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        aria-label="Profile photo file"
        onChange={(event) => {
          handleFile(event.target.files?.[0])
          event.target.value = ""
        }}
      />

      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <span aria-live="polite">{isPending ? "Saving…" : "JPG, PNG, WebP · 2 MB"}</span>
        {photoUrl && !isPending && (
          <Button type="button" variant="ghost" size="sm" className="h-6 px-1.5 text-xs text-muted-foreground hover:text-destructive" onClick={handleRemove}>
            <Trash2 className="h-3 w-3" /> Remove
          </Button>
        )}
      </div>
    </div>
  )
}

export default ProfilePhotoEditor
