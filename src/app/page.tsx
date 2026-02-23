import { SEED_POLLS, SEED_OPTIONS } from '@/lib/seed'
import { HomeClient } from './client'

export default function HomePage(): React.ReactElement {
  return <HomeClient polls={SEED_POLLS} options={SEED_OPTIONS} userTier="free" />
}
