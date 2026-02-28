'use client'

import { SignIn } from '@clerk/nextjs'

export function DashboardAuth() {
  return (
    <div className="flex h-screen bg-[#FAFAFA]" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center">
            <div className="w-10 h-10 rounded-xl bg-black flex items-center justify-center mx-auto mb-5">
              <span className="text-sm font-bold text-white tracking-tight">S</span>
            </div>
            <h1 className="text-[22px] font-semibold text-gray-900 tracking-tight">Sign in to SAUT</h1>
            <p className="text-[13px] text-gray-500 mt-1.5">Sentiment intelligence dashboard</p>
          </div>

          <SignIn
            appearance={{
              elements: {
                rootBox: 'w-full',
                card: 'shadow-none border-0 p-0 w-full',
                headerTitle: 'hidden',
                headerSubtitle: 'hidden',
                socialButtonsBlockButton: 'border border-gray-200 rounded-lg h-10 text-[13px] font-medium text-gray-700 hover:bg-gray-50',
                formFieldInput: 'rounded-lg border-gray-200 h-10 text-[13px] focus:border-gray-400 focus:ring-0',
                formButtonPrimary: 'bg-gray-900 hover:bg-gray-800 rounded-lg h-10 text-[13px] font-medium',
                footerAction: 'text-[12px]',
                footerActionLink: 'text-gray-900 font-medium',
              },
            }}
            routing="hash"
            forceRedirectUrl="/dashboard"
          />
        </div>
      </div>
    </div>
  )
}
