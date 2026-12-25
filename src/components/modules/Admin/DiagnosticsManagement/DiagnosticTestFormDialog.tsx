"use client"

import { FormInput, FormTextarea } from "@/components/shared/form/FormInput"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { createDiagnosticTestAction, updateDiagnosticTestAction } from "@/services/diagnostic.services"
import { type IDiagnosticTest } from "@/types/diagnostic.types"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

interface DiagnosticTestFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this test; create a new one when empty. */
  test?: IDiagnosticTest | null
  /** Existing categories, offered as suggestions. */
  categories: string[]
}

type Values = { name: string; category: string; price: string; preparation: string; description: string; isActive: boolean }

const toValues = (test?: IDiagnosticTest | null): Values => ({
  name: test?.name ?? "",
  category: test?.category ?? "",
  price: test ? String(test.price) : "",
  preparation: test?.preparation ?? "",
  description: test?.description ?? "",
  isActive: test?.isActive ?? true,
})

const DiagnosticTestFormDialog = ({ open, onOpenChange, test, categories }: DiagnosticTestFormDialogProps) => {
  const isEdit = !!test
  const queryClient = useQueryClient()
  const [values, setValues] = useState<Values>(() => toValues(test))
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({})
  const [prevKey, setPrevKey] = useState<string | null>(null)

  // Reset whenever the dialog opens for a different test.
  const key = open ? (test?.id ?? "new") : null
  if (key !== prevKey) {
    setPrevKey(key)
    setValues(toValues(test))
    setErrors({})
  }

  const set = <K extends keyof Values>(field: K, value: Values[K]) => setValues((v) => ({ ...v, [field]: value }))

  const { mutateAsync, isPending } = useMutation({
    mutationFn: async () => {
      const payload = {
        name: values.name.trim(),
        category: values.category.trim() || null,
        price: Number(values.price),
        preparation: values.preparation.trim() || null,
        description: values.description.trim() || null,
        isActive: values.isActive,
      }
      return isEdit ? updateDiagnosticTestAction(test!.id, payload) : createDiagnosticTestAction(payload)
    },
  })

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (values.name.trim().length < 2) next.name = "Enter the test name"
    const price = Number(values.price)
    if (!values.price.trim() || !Number.isFinite(price) || price <= 0) next.price = "Enter a price above 0"
    setErrors(next)
    if (Object.keys(next).length) return

    const result = await mutateAsync()
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.success(isEdit ? "Test updated" : "Test added to the catalog")
    void queryClient.invalidateQueries({ queryKey: ["diagnostic-tests"] })
    void queryClient.invalidateQueries({ queryKey: ["diagnostic-orders"] })
    onOpenChange(false)
  }

  const priceChanged = isEdit && values.price.trim() !== "" && Number(values.price) !== test?.price

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit test" : "Add a test"}</DialogTitle>
            <DialogDescription>Doctors pick tests from this catalog; patients see the price and pay online.</DialogDescription>
          </DialogHeader>

          <FormInput
            id="dt-name"
            label="Test name"
            placeholder="e.g. Complete Blood Count (CBC)"
            maxLength={120}
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            error={errors.name}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              id="dt-category"
              label="Category (optional)"
              placeholder="e.g. Blood, Imaging"
              list="dt-categories"
              maxLength={60}
              value={values.category}
              onChange={(e) => set("category", e.target.value)}
            />
            <FormInput
              id="dt-price"
              label="Price (BDT)"
              type="number"
              inputMode="decimal"
              min={1}
              step="any"
              placeholder="e.g. 400"
              value={values.price}
              onChange={(e) => set("price", e.target.value)}
              error={errors.price}
              hint={priceChanged ? "Unpaid prescriptions with this test will use the new price." : undefined}
            />
          </div>
          <datalist id="dt-categories">
            {categories.map((c) => <option key={c} value={c} />)}
          </datalist>
          <FormInput
            id="dt-preparation"
            label="Preparation (optional)"
            placeholder="e.g. Fasting 10–12 hours"
            maxLength={200}
            value={values.preparation}
            onChange={(e) => set("preparation", e.target.value)}
            hint="Shown to the patient when the doctor adds no note."
          />
          <FormTextarea
            id="dt-description"
            label="Description (optional)"
            rows={3}
            maxLength={1000}
            placeholder="What the test checks"
            value={values.description}
            onChange={(e) => set("description", e.target.value)}
          />
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <Checkbox checked={values.isActive} onCheckedChange={(checked) => set("isActive", checked === true)} className="mt-0.5" />
            <span>
              Active
              <span className="block text-xs text-muted-foreground">Inactive tests can&apos;t be prescribed but stay on old prescriptions.</span>
            </span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save changes" : "Add test"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default DiagnosticTestFormDialog
