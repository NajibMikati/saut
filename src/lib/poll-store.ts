import type { Poll, PollOption } from '@/types'
import { SEED_POLLS, SEED_OPTIONS } from './seed'

const polls: Poll[] = [...SEED_POLLS]
const options: Record<string, PollOption[]> = { ...SEED_OPTIONS }

export function getAllPolls(): Poll[] {
  return polls
}

export function getAllOptions(): Record<string, PollOption[]> {
  return options
}

export function addPoll(poll: Poll, pollOptions: PollOption[]): void {
  polls.push(poll)
  options[poll.id] = pollOptions
}

export function getPollById(id: string): Poll | undefined {
  return polls.find((p) => p.id === id)
}

export function getAllQuestions(): string[] {
  return polls.map((p) => p.topic)
}
