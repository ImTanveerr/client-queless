import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface BaseProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
}

type FormInputProps = BaseProps & React.ComponentProps<typeof Input>;

/** Label + input + inline error, for simple state-driven forms. */
export const FormInput = ({ id, label, error, hint, className, ...props }: FormInputProps) => (
  <div className={cn("space-y-1.5", className)}>
    <Label htmlFor={id} className={cn(error && "text-destructive")}>
      {label}
    </Label>
    <Input id={id} name={props.name ?? id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
    {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    {error && (
      <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
        {error}
      </p>
    )}
  </div>
);

type FormTextareaProps = BaseProps & React.ComponentProps<typeof Textarea>;

export const FormTextarea = ({ id, label, error, hint, className, ...props }: FormTextareaProps) => (
  <div className={cn("space-y-1.5", className)}>
    <Label htmlFor={id} className={cn(error && "text-destructive")}>
      {label}
    </Label>
    <Textarea id={id} name={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
    {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    {error && (
      <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
        {error}
      </p>
    )}
  </div>
);

/** Maps a failed zod parse to { fieldPath: firstMessage }. */
export const zodFieldErrors = (issues: { path: PropertyKey[]; message: string }[]) => {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
};
