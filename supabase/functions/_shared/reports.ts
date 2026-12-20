import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildSimplePdf } from './pdf.ts';

export function monthStart(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export async function nextVersionNumber(
  service: SupabaseClient,
  reportId: string,
): Promise<number> {
  const { data } = await service
    .from('monthly_report_versions')
    .select('version_number')
    .eq('report_id', reportId)
    .order('version_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data?.version_number ?? 0) + 1;
}

export async function buildMonthlyPdf(
  service: SupabaseClient,
  reportMonth: string,
): Promise<{ title: string; description: string; bytes: Uint8Array }> {
  const [year, month] = reportMonth.split('-').map(Number);
  const summary = await service.rpc('get_monthly_summary', { year, month });
  const title = `Life OS report ${reportMonth.slice(0, 7)}`;
  const description = summary.error
    ? 'Monthly summary was unavailable when this report was generated.'
    : `Career ${summary.data?.career_minutes ?? 'not recorded'} min, Startup ${summary.data?.startup_minutes ?? 'not recorded'} min.`;

  const lines = [
    `Month: ${reportMonth}`,
    `Sleep average minutes: ${summary.data?.sleep_average_minutes ?? 'not recorded'}`,
    `Gym attended days: ${summary.data?.gym_attended_days ?? 'not recorded'}`,
    `Habit consistency: ${summary.data?.habit_consistency ?? 'not recorded'}`,
    `Career minutes: ${summary.data?.career_minutes ?? 'not recorded'}`,
    `Startup minutes: ${summary.data?.startup_minutes ?? 'not recorded'}`,
    `Combined minutes: ${summary.data?.combined_minutes ?? 'not recorded'}`,
  ];

  return { title, description, bytes: buildSimplePdf(title, lines) };
}

export async function uploadPdf(
  service: SupabaseClient,
  bucket: string,
  path: string,
  bytes: Uint8Array,
  cacheControl?: string,
) {
  return service.storage.from(bucket).upload(path, bytes, {
    contentType: 'application/pdf',
    upsert: false,
    cacheControl,
  });
}
