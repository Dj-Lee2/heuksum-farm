// 원문 대조용 자료. 저작권 때문에 공개 저장소에는 없으며, 없으면 그 대조 시험만 건너뛴다
import { existsSync, readFileSync } from 'node:fs'
export const src = f => { const u = new URL('./' + f, import.meta.url); return existsSync(u) ? JSON.parse(readFileSync(u)) : null }
export const need = s => ({ skip: s ? false : '원문 자료 없음(공개본)' })
