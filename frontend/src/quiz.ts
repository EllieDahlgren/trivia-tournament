export type Question = { text: string; choices: string[]; correct_index: number; time_limit: number }
export type Quiz = { id?: number; title: string; questions: Question[] }

export const blankQuestion = (): Question =>
  ({ text: '', choices: ['', '', '', ''], correct_index: 0, time_limit: 20 })