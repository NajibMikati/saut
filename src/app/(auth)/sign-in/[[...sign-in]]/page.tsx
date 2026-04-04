import { SignIn } from '@clerk/nextjs'
import Image from 'next/image'

export default function SignInPage(): React.ReactElement {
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
      <SignIn
        appearance={{
          elements: {
            rootBox: 'w-full max-w-[400px]',
            card: 'w-full shadow-none border border-border rounded-xl bg-bg-secondary',
          },
        }}
      />
      <p className="mt-6 text-[13px] text-text-tertiary">
        Real-time public opinion intelligence
      </p>
    </div>
  )
}
