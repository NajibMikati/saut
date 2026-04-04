import { SignUp } from '@clerk/nextjs'
import Image from 'next/image'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'SAUT Enterprise — Sign Up',
  description: 'Create your SAUT Enterprise account for real-time sentiment intelligence.',
}

export default function EnterpriseSignUpPage(): React.ReactElement {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4">
      <div className="mb-8">
        <Image
          src="/logo-white@3x.png"
          alt="SAUT"
          width={110}
          height={47}
          className="hidden dark:block"
          priority
          unoptimized
        />
        <Image
          src="/logo-black@3x.png"
          alt="SAUT"
          width={110}
          height={47}
          className="block dark:hidden"
          priority
          unoptimized
        />
      </div>
      <div className="mb-4 text-center">
        <span className="inline-block rounded-full bg-black/5 dark:bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
          Enterprise
        </span>
      </div>
      <SignUp
        appearance={{
          elements: {
            rootBox: 'w-full max-w-[400px]',
            card: 'w-full shadow-none border border-border rounded-xl bg-bg-secondary',
          },
        }}
        unsafeMetadata={{ tier: 'enterprise' }}
        forceRedirectUrl="/dashboard"
      />
      <p className="mt-6 text-[13px] text-text-tertiary">
        Enterprise sentiment intelligence platform
      </p>
    </div>
  )
}
