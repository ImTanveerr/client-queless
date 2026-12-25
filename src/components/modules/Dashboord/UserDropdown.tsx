"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { logoutAction } from "@/services/auth.services"
import { UserInfo } from "@/types/user.types"
import { useQueryClient } from "@tanstack/react-query"
import { Key, Loader2, LogOut, User } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

interface UserDropdownProps{
    userInfo : UserInfo
}

const UserDropdown = ({ userInfo }: UserDropdownProps) => {
  const queryClient = useQueryClient()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async (event: Event) => {
    // Keep the menu open so the spinner is visible while logging out.
    event.preventDefault()
    if (isLoggingOut) return
    setIsLoggingOut(true)

    try {
      await logoutAction()
    } catch {
      toast.error("Couldn't reach the server, but you've been signed out on this device.")
    }

    // Drop cached data from this user's session, then do a full page load so no
    // client or server state from the old session survives.
    queryClient.clear()
    window.location.replace("/login")
  }

  return (
    <DropdownMenu>
        <DropdownMenuTrigger asChild>
            <Button variant={"ghost"} size={"icon"} className="rounded-full p-0" aria-label="Account menu">
                <Avatar className="h-9 w-9 ring-2 ring-border">
                    <AvatarImage src={userInfo.image ?? undefined} alt="" className="object-cover" />
                    <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                        {userInfo.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>
            </Button>
        </DropdownMenuTrigger>


        <DropdownMenuContent align={"end"} className="w-56">
            <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">
                        {userInfo.name}
                    </p>

                    <p className="text-xs text-muted-foreground">
                        {userInfo.email}
                    </p>

                    <p className="text-xs text-primary capitalize">
                        {userInfo.role.toLowerCase().replace("_", " ")}
                    </p>
                </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator/>

            {/* asChild makes the whole row the link, not just its text */}
            <DropdownMenuItem asChild className="cursor-pointer">
                <Link href={"/my-profile"}>
                    <User className="mr-2 h-4 w-4"/>
                    My Profile
                </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild className="cursor-pointer">
                <Link href={"/change-password"}>
                    <Key className="mr-2 h-4 w-4"/>
                    Change Password
                </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator/>


            <DropdownMenuItem
                onSelect={handleLogout}
                disabled={isLoggingOut}
                className="cursor-pointer text-red-600 focus:text-red-600"
            >
                {isLoggingOut ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <LogOut className="mr-2 h-4 w-4"/>}
                {isLoggingOut ? "Logging out..." : "Logout"}
            </DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default UserDropdown
