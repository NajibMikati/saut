import { getAllPolls, getAllOptions } from '@/lib/poll-store'
import { HomeClient } from './client'

export const dynamic = 'force-dynamic'

export default async function HomePage(): Promise<React.ReactElement> {
  const [polls, options] = await Promise.all([getAllPolls(), getAllOptions()])
  return <HomeClient polls={polls} options={options} userTier="free" />
}
