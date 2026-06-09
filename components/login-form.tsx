"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { HugeiconsIcon } from "@hugeicons/react"
import { LayoutBottomIcon } from "@hugeicons/core-free-icons"
import { loginWithTorBoxKey } from "@/app/actions"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [apiKey, setApiKey] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const result = await loginWithTorBoxKey(apiKey)

    if (result.success) {
      // Login com sucesso, redireciona para o dashboard
      window.location.href = "/dashboard"
    } else {
      setError(result.error || "Ocorreu um erro ao realizar o login.")
      setIsLoading(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <form onSubmit={handleSubmit}>
        <FieldGroup>
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-2">
              <HugeiconsIcon icon={LayoutBottomIcon} strokeWidth={2} className="size-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Conectar ao TorBox</h1>
            <FieldDescription className="text-muted-foreground text-sm">
              Insira sua chave de API do TorBox para acessar o painel.
            </FieldDescription>
          </div>
          
          <Field className="space-y-2">
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="apiKey" className="font-semibold text-sm">API Key do TorBox</FieldLabel>
              <a 
                href="https://torbox.app/control" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline transition-all duration-200"
              >
                Onde encontrar minha chave?
              </a>
            </div>
            <Input
              id="apiKey"
              type="password"
              placeholder="Digite ou cole sua API Key aqui..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              disabled={isLoading}
              required
              className="font-mono text-sm tracking-wider"
            />
          </Field>

          {error && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive font-medium animate-in fade-in slide-in-from-top-1 duration-200">
              {error}
            </div>
          )}

          <Field>
            <Button type="submit" disabled={isLoading} className="w-full relative transition-all duration-300">
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Validando chave...
                </span>
              ) : (
                "Entrar no Sistema"
              )}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </div>
  )
}
