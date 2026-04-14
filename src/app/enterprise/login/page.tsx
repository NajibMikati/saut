'use client'

import { SignIn, useUser, useOrganizationList } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

export default function EnterpriseLoginPage() {
  const { isSignedIn } = useUser()
  const { userMemberships } = useOrganizationList({ userMemberships: true })
  const router = useRouter()

  useEffect(() => {
    if (isSignedIn && userMemberships.data && userMemberships.data.length > 0) {
      router.replace('/dashboard')
    }
  }, [isSignedIn, userMemberships.data, router])

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090B] flex flex-col">
      <header className="border-b border-gray-200/60 dark:border-white/[0.06]">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between h-14 px-6">
          <Link href="/" className="shrink-0 flex items-center">
            <Logo variant="full" />
          </Link>
          <Link
            href="/enterprise"
            className="text-sm text-gray-500 dark:text-gray-400 no-underline hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            ← Back to Enterprise
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white tracking-tight">
              Enterprise Sign In
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Sign in with the credentials provided by your organization.
            </p>
          </div>

          <SignIn
            appearance={{
              elements: {
                rootBox: 'w-full',
                card: 'shadow-none border border-gray-200 dark:border-[#27272A] w-full',
                headerTitle: 'hidden',
                headerSubtitle: 'hidden',
                socialButtonsBlockButton: 'border-gray-200 dark:border-[#27272A] hover:bg-gray-50 dark:hover:bg-[#18181B]',
                formButtonPrimary: 'bg-[#242627] hover:bg-[#242627]/90 text-white shadow-none',
                footer: 'hidden',
              },
            }}
            forceRedirectUrl="/dashboard"
          />

          <p className="text-center text-xs text-gray-400 dark:text-gray-500">
            Don&apos;t have enterprise access?{' '}
            <Link href="/enterprise/contact" className="text-gray-600 dark:text-gray-300 hover:underline">
              Contact sales
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
