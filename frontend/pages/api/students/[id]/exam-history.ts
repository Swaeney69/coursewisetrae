import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../../../lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id, page = '1', limit = '10' } = req.query
  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed')
  
  try {
    if (supabase) {
      const pageNum = parseInt(page as string, 10)
      const limitNum = parseInt(limit as string, 10)
      const offset = (pageNum - 1) * limitNum

      // Get total count for pagination
      const { count, error: countError } = await supabase
        .from('exams')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', id as string)

      if (countError) return res.status(400).send(countError.message)

      // Get paginated exam history
      const { data, error } = await supabase
        .from('exams')
        .select('id, score, path, created_at, completion_score')
        .eq('user_id', id as string)
        .order('created_at', { ascending: false })
        .range(offset, offset + limitNum - 1)

      if (error) return res.status(400).send(error.message)

      const totalPages = Math.ceil((count || 0) / limitNum)

      return res.json({
        exams: data || [],
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalCount: count || 0,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1
        }
      })
    }
    return res.json({ exams: [], pagination: { currentPage: 1, totalPages: 0, totalCount: 0, hasNextPage: false, hasPrevPage: false } })
  } catch (e: any) {
    return res.status(500).send(e?.message || 'Get exam history error')
  }
}