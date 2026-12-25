import PageHeader from "@/components/shared/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Construction } from "lucide-react"

interface ApiPendingNoticeProps {
  title: string
  description: string
  /** The backend endpoint this page is waiting for, e.g. "GET /patients". */
  endpoint: string
}

/** Shown on pages whose backend endpoint doesn't exist yet. */
const ApiPendingNotice = ({ title, description, endpoint }: ApiPendingNoticeProps) => (
  <div>
    <PageHeader title={title} description={description} />
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
        <Construction className="h-10 w-10 text-muted-foreground" />
        <div className="space-y-1">
          <p className="font-medium">Coming soon</p>
          <p className="max-w-md text-sm text-muted-foreground">
            This page needs a backend endpoint that isn&apos;t available yet (<code className="rounded bg-muted px-1 py-0.5 text-xs">{endpoint}</code>).
          </p>
        </div>
      </CardContent>
    </Card>
  </div>
)

export default ApiPendingNotice
