export const KNOWLEDGE_RETENTION_DAYS = 7

const dayKey = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())

/** 套餐有效至到期日当天结束；保留期从次日开始，按本地日历日计算。 */
export function knowledgeExpiry(expire: string, now = new Date()) {
  const lastActiveDay = new Date(`${expire}T00:00:00`)
  const remainingDays = 1 + (dayKey(lastActiveDay) - dayKey(now)) / 864e5
  const expired = remainingDays <= 0
  const retentionDays = expired ? Math.max(0, KNOWLEDGE_RETENTION_DAYS + remainingDays) : KNOWLEDGE_RETENTION_DAYS
  return { remainingDays, expired, retentionDays, showReminder: remainingDays <= KNOWLEDGE_RETENTION_DAYS }
}

export type KnowledgeExpiry = ReturnType<typeof knowledgeExpiry>
